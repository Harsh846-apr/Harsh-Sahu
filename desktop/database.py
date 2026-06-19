"""
Local SQLite3 Database Controller for Desktop Habit Tracker
Handles relational tables, multi-profile isolation, and gamification streaks.
"""

import sqlite3
import os
import json
from datetime import datetime, timedelta

DB_FILE = "habits.db"

class LocalDatabase:
    def __init__(self):
        self.db_path = DB_FILE
        self.initialize_tables()

    def get_connection(self):
        """Standard thread-safe connection builder."""
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row  # Access columns by name easily
        return conn

    def initialize_tables(self):
        """Initializes tables for Multi-profile support, Habits CRUD, Log dates and achievements."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # 1. Profile / Users table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    email TEXT,
                    display_name TEXT NOT NULL,
                    photo_url TEXT,
                    xp INTEGER DEFAULT 0,
                    level INTEGER DEFAULT 1,
                    is_guest INTEGER DEFAULT 1
                )
            """)
            
            # 2. Habits register
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS habits (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    name TEXT NOT NULL,
                    description TEXT,
                    category TEXT NOT NULL,
                    priority TEXT NOT NULL,
                    frequency TEXT DEFAULT 'daily',
                    xp_reward INTEGER NOT NULL,
                    created_at TEXT NOT NULL,
                    streak INTEGER DEFAULT 0,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """)
            
            # 3. Completion logs
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS completions (
                    id TEXT PRIMARY KEY,
                    habit_id TEXT NOT NULL,
                    completed_date TEXT NOT NULL, -- Format: YYYY-MM-DD
                    xp_gained INTEGER NOT NULL,
                    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
                    UNIQUE(habit_id, completed_date)
                )
            """)

            # 4. Achievements / Badges
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS achievements (
                    id TEXT NOT NULL,
                    user_id TEXT NOT NULL,
                    title TEXT NOT NULL,
                    description TEXT NOT NULL,
                    icon TEXT NOT NULL,
                    unlocked_at TEXT, -- Nullable until unlocked
                    xp_bonus INTEGER NOT NULL,
                    target_count INTEGER NOT NULL,
                    metric TEXT NOT NULL,
                    PRIMARY KEY (id, user_id),
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """)
            
            # 5. Daily Task / To-Do table
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS todos (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    text TEXT NOT NULL,
                    completed INTEGER DEFAULT 0,
                    created_at TEXT NOT NULL, -- Format: YYYY-MM-DD
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
                )
            """)
            
            conn.commit()
            
            # Pre-populate default Guest profile if empty
            cursor.execute("SELECT COUNT(*) FROM users")
            if cursor.fetchone()[0] == 0:
                cursor.execute("""
                    INSERT INTO users (id, email, display_name, photo_url, xp, level, is_guest)
                    VALUES ('user_local', NULL, 'Offline Pioneer', NULL, 0, 1, 1)
                """)
                self._seed_default_achievements(conn, 'user_local')
                conn.commit()

    def _seed_default_achievements(self, conn, user_id):
        """Seeds base badges registry for a profile partition."""
        achievements_seed = [
            ('ach_first', 'First Step', 'Complete your first habit task', 'CheckCircle', 100, 1, 'habits_completed'),
            ('ach_streak_3', 'Consistency Starter', 'Maintain an active 3-day streak', 'Zap', 200, 3, 'streak_active'),
            ('ach_streak_7', 'Unstoppable Force', 'Maintain an active 7-day streak', 'Flame', 500, 7, 'streak_active'),
            ('ach_lvl_2', 'Habit Initiate', 'Reach Character Level 2', 'TrendingUp', 300, 2, 'level_reached'),
            ('ach_lvl_5', 'Self-Mastery', 'Reach Character Level 5', 'Award', 1000, 5, 'level_reached')
        ]
        
        cursor = conn.cursor()
        for ach in achievements_seed:
            cursor.execute("""
                INSERT OR IGNORE INTO achievements (id, user_id, title, description, icon, unlocked_at, xp_bonus, target_count, metric)
                VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?)
            """, (ach[0], user_id, ach[1], ach[2], ach[3], ach[4], ach[5], ach[6]))

    # --- USER PROFILE OPERATIONS ---
    def get_or_create_user(self, user_id, email=None, display_name="User", photo_url=None, is_guest=0):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            user = cursor.fetchone()
            if not user:
                cursor.execute("""
                    INSERT INTO users (id, email, display_name, photo_url, xp, level, is_guest)
                    VALUES (?, ?, ?, ?, 0, 1, ?)
                """, (user_id, email, display_name, photo_url, is_guest))
                self._seed_default_achievements(conn, user_id)
                conn.commit()
                cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
                user = cursor.fetchone()
            return dict(user)

    def update_user_stats(self, user_id, xp, level):
        with self.get_connection() as conn:
            conn.execute("UPDATE users SET xp = ?, level = ? WHERE id = ?", (xp, level, user_id))
            conn.commit()

    # --- HABITS CRUD OPERATIONS ---
    def get_user_habits(self, user_id):
        """Loads habits alongside historical completion matrices."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            # Fetch habits
            cursor.execute("SELECT * FROM habits WHERE user_id = ?", (user_id,))
            habits = [dict(h) for h in cursor.fetchall()]
            
            for h in habits:
                # Add historical dates
                cursor.execute("SELECT completed_date FROM completions WHERE habit_id = ?", (h['id'],))
                h['history'] = [row['completed_date'] for row in cursor.fetchall()]
                
                # Verify if completed today
                today_str = datetime.now().strftime("%Y-%m-%d")
                h['completedToday'] = today_str in h['history']
                
                # Recalculate streak
                h['streak'] = self._calculate_compiled_streak(h['history'])
                
                # Sync recalculated streak to DB
                cursor.execute("UPDATE habits SET streak = ? WHERE id = ?", (h['streak'], h['id']))
                
            conn.commit()
            return habits

    def create_habit(self, habit_id, user_id, name, description, category, priority, frequency):
        xp_reward = 30 if priority == 'high' else (20 if priority == 'medium' else 10)
        created_at = datetime.now().strftime("%Y-%m-%d")
        
        with self.get_connection() as conn:
            conn.execute("""
                INSERT INTO habits (id, user_id, name, description, category, priority, frequency, xp_reward, created_at, streak)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
            """, (habit_id, user_id, name, description, category, priority, frequency, xp_reward, created_at))
            conn.commit()
            
        return {
            "id": habit_id,
            "user_id": user_id,
            "name": name,
            "description": description,
            "category": category,
            "priority": priority,
            "frequency": frequency,
            "xpReward": xp_reward,
            "createdAt": created_at,
            "streak": 0,
            "completedToday": False,
            "history": []
        }

    def update_habit(self, habit_id, name, description, category, priority, frequency):
        xp_reward = 30 if priority == 'high' else (25 if priority == 'medium' else 10)
        with self.get_connection() as conn:
            conn.execute("""
                UPDATE habits 
                SET name = ?, description = ?, category = ?, priority = ?, frequency = ?, xp_reward = ?
                WHERE id = ?
            """, (name, description, category, priority, frequency, xp_reward, habit_id))
            conn.commit()
        return True

    def delete_habit(self, habit_id):
        with self.get_connection() as conn:
            conn.execute("DELETE FROM habits WHERE id = ?", (habit_id,))
            conn.commit()
        return True

    # --- COMPLETIONS & STREAKS LOGIC ---
    def toggle_completion(self, habit_id, user_id, date_str):
        """Performs transactional check-off. Recalculates levels, XP, and badges increments."""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            
            # 1. Fetch habit details
            cursor.execute("SELECT * FROM habits WHERE id = ?", (habit_id,))
            habit = cursor.fetchone()
            if not habit:
                raise ValueError("Habit index does not exist")
                
            xp_unit = habit['xp_reward']
            
            # 2. Check if already marked
            cursor.execute("SELECT id FROM completions WHERE habit_id = ? AND completed_date = ?", (habit_id, date_str))
            existing = cursor.fetchone()
            
            xp_gained = 0
            if existing:
                # Remove completion log
                cursor.execute("DELETE FROM completions WHERE habit_id = ? AND completed_date = ?", (habit_id, date_str))
                xp_gained = -xp_unit
            else:
                # Insert completion log
                log_id = f"log_{datetime.now().timestamp()}"
                cursor.execute("""
                    INSERT INTO completions (id, habit_id, completed_date, xp_gained)
                    VALUES (?, ?, ?, ?)
                """, (log_id, habit_id, date_str, xp_unit))
                xp_gained = xp_unit
                
            conn.commit()
            
            # 3. Compile history and recalculate streak
            cursor.execute("SELECT completed_date FROM completions WHERE habit_id = ?", (habit_id,))
            history_dates = [row['completed_date'] for row in cursor.fetchall()]
            new_streak = self._calculate_compiled_streak(history_dates)
            
            cursor.execute("UPDATE habits SET streak = ? WHERE id = ?", (new_streak, habit_id))
            conn.commit()

            # 4. Apply XP to user profile
            cursor.execute("SELECT xp, level, display_name, email, photo_url, is_guest FROM users WHERE id = ?", (user_id,))
            profile = dict(cursor.fetchone())
            
            old_level = profile['level']
            current_xp = max(0, profile['xp'] + xp_gained)
            current_level = old_level
            
            # Standard level threshold calculation: Level * 200 XP
            level_up = False
            while current_xp >= current_level * 200:
                current_xp -= current_level * 200
                current_level += 1
                level_up = True
                
            cursor.execute("UPDATE users SET xp = ?, level = ? WHERE id = ?", (current_xp, current_level, user_id))
            conn.commit()

            # 5. Check milestones to unlock achievements
            unlocked_achievements = self._check_achievements_milestones(conn, user_id, current_level)
            
            # Add reward XP for newly unlocked achievements
            if unlocked_achievements:
                for ach in unlocked_achievements:
                    current_xp += ach['xp_bonus']
                
                while current_xp >= current_level * 200:
                    current_xp -= current_level * 200
                    current_level += 1
                    level_up = True
                
                cursor.execute("UPDATE users SET xp = ?, level = ? WHERE id = ?", (current_xp, current_level, user_id))
                conn.commit()

            # Reload updated records
            cursor.execute("SELECT * FROM habits WHERE id = ?", (habit_id,))
            updated_habit = dict(cursor.fetchone())
            updated_habit['history'] = history_dates
            updated_habit['completedToday'] = date_str in history_dates

            return {
                "habit": updated_habit,
                "xpGained": xp_gained,
                "leveledUp": level_up,
                "unlockedAchievements": unlocked_achievements
            }

    def _calculate_compiled_streak(self, history_dates):
        if not history_dates:
            return 0
        sorted_dates = sorted(list(set(history_dates)), reverse=True)
        
        today_str = datetime.now().strftime("%Y-%m-%d")
        yesterday_str = (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d")
        
        if sorted_dates[0] not in [today_str, yesterday_str]:
            return 0
            
        streak = 0
        curr_chk = datetime.now() if sorted_dates[0] == today_str else datetime.now() - timedelta(days=1)
        
        while True:
            chk_str = curr_chk.strftime("%Y-%m-%d")
            if chk_str in sorted_dates:
                streak += 1
                curr_chk -= timedelta(days=1)
            else:
                break
                
        return streak

    def _check_achievements_milestones(self, conn, user_id, current_level):
        """Examines the user profile criteria to flag achievements unlocks."""
        cursor = conn.cursor()
        
        # Pull required stats
        cursor.execute("""
            SELECT COUNT(*) FROM completions c
            JOIN habits h ON c.habit_id = h.id
            WHERE h.user_id = ?
        """, (user_id,))
        total_completions = cursor.fetchone()[0]
        
        cursor.execute("SELECT MAX(streak) FROM habits WHERE user_id = ?", (user_id,))
        max_streak = cursor.fetchone()[0] or 0
        
        # Load locked achievements
        cursor.execute("SELECT * FROM achievements WHERE user_id = ? AND unlocked_at IS NULL", (user_id,))
        locked_badges = cursor.fetchall()
        
        newly_unlocked = []
        now_str = datetime.now().isoformat()
        
        for ach in locked_badges:
            unlock = False
            metric = ach['metric']
            target = ach['target_count']
            
            if metric == 'habits_completed' and total_completions >= target:
                unlock = True
            elif metric == 'streak_active' and max_streak >= target:
                unlock = True
            elif metric == 'level_reached' and current_level >= target:
                unlock = True
                
            if unlock:
                cursor.execute("""
                    UPDATE achievements 
                    SET unlocked_at = ? 
                    WHERE id = ? AND user_id = ?
                """, (now_str, ach['id'], user_id))
                
                newly_unlocked.append({
                    "id": ach['id'],
                    "title": ach['title'],
                    "description": ach['description'],
                    "icon": ach['icon'],
                    "unlockedAt": now_str,
                    "xpBonus": ach['xp_bonus']
                })
                
        conn.commit()
        return newly_unlocked

    def get_achievements(self, user_id):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM achievements WHERE user_id = ?", (user_id,))
            return [dict(row) for row in cursor.fetchall()]

    # --- PORTABILITY & EXPORT ---
    def wipe_all_data(self, user_id):
        with self.get_connection() as conn:
            conn.execute("DELETE FROM completions WHERE habit_id IN (SELECT id FROM habits WHERE user_id = ?)", (user_id,))
            conn.execute("DELETE FROM habits WHERE user_id = ?", (user_id,))
            conn.execute("UPDATE achievements SET unlocked_at = NULL WHERE user_id = ?", (user_id,))
            conn.execute("UPDATE users SET xp = 0, level = 1 WHERE id = ?", (user_id,))
            conn.commit()
        return True

    def export_backup_bundle(self, user_id):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM users WHERE id = ?", (user_id,))
            profile = dict(cursor.fetchone())
            
            cursor.execute("SELECT * FROM habits WHERE user_id = ?", (user_id,))
            habits = [dict(h) for h in cursor.fetchall()]
            
            for h in habits:
                cursor.execute("SELECT completed_date FROM completions WHERE habit_id = ?", (h['id'],))
                h['history'] = [row['completed_date'] for row in cursor.fetchall()]
                
            cursor.execute("SELECT * FROM achievements WHERE user_id = ?", (user_id,))
            achievements = [dict(a) for a in cursor.fetchall()]
            
            return {
                "profile": profile,
                "habits": habits,
                "achievements": achievements,
                "version": 1
            }

    def import_backup_bundle(self, user_id, backup_dict):
        try:
            profile = backup_dict.get("profile")
            habits = backup_dict.get("habits", [])
            achievements = backup_dict.get("achievements", [])
            
            if not profile or "xp" not in profile:
                return False
                
            with self.get_connection() as conn:
                cursor = conn.cursor()
                
                # Restore User Profile stats
                cursor.execute("""
                    UPDATE users 
                    SET display_name = ?, photo_url = ?, xp = ?, level = ?
                    WHERE id = ?
                """, (profile.get("display_name", "User"), profile.get("photo_url"), profile.get("xp", 0), profile.get("level", 1), user_id))
                
                # Restore Habits & completions
                cursor.execute("DELETE FROM completions WHERE habit_id IN (SELECT id FROM habits WHERE user_id = ?)", (user_id,))
                cursor.execute("DELETE FROM habits WHERE user_id = ?", (user_id,))
                
                for h in habits:
                    cursor.execute("""
                        INSERT INTO habits (id, user_id, name, description, category, priority, frequency, xp_reward, created_at, streak)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (h['id'], user_id, h['name'], h['description'], h['category'], h['priority'], h.get('frequency', 'daily'), h['xp_reward'], h['created_at'], h['streak']))
                    
                    for date_log in h.get('history', []):
                        log_id = f"imported_log_{datetime.now().timestamp()}_{h['id']}_{date_log}"
                        cursor.execute("""
                            INSERT OR IGNORE INTO completions (id, habit_id, completed_date, xp_gained)
                            VALUES (?, ?, ?, ?)
                        """, (log_id, h['id'], date_log, h['xp_reward']))
                
                # Restore unlocked achievements
                for ach in achievements:
                    cursor.execute("""
                        UPDATE achievements 
                        SET unlocked_at = ? 
                        WHERE id = ? AND user_id = ?
                    """, (ach.get("unlocked_at"), ach["id"], user_id))
                    
                conn.commit()
            return True
        except Exception as e:
            print("Import failed:", e)
            return False

    # --- TODOS / DAILY TASKS CONTROLS ---
    def get_todos(self, user_id):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM todos WHERE user_id = ?", (user_id,))
            rows = cursor.fetchall()
            todos = []
            for row in rows:
                todo = dict(row)
                todo['completed'] = bool(todo['completed'])
                todo['createdAt'] = todo['created_at']
                todos.append(todo)
            return todos

    def create_todo(self, todo_id, user_id, text):
        created_at = datetime.now().strftime("%Y-%m-%d")
        with self.get_connection() as conn:
            conn.execute("""
                INSERT INTO todos (id, user_id, text, completed, created_at)
                VALUES (?, ?, ?, 0, ?)
            """, (todo_id, user_id, text, created_at))
            conn.commit()
        return {
            "id": todo_id,
            "user_id": user_id,
            "text": text,
            "completed": False,
            "createdAt": created_at
        }

    def toggle_todo(self, todo_id, user_id):
        with self.get_connection() as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT completed FROM todos WHERE id = ? AND user_id = ?", (todo_id, user_id))
            row = cursor.fetchone()
            if not row:
                return None
            new_val = 0 if row['completed'] else 1
            conn.execute("UPDATE todos SET completed = ? WHERE id = ? AND user_id = ?", (new_val, todo_id, user_id))
            conn.commit()
            
            cursor.execute("SELECT * FROM todos WHERE id = ?", (todo_id,))
            todo = dict(cursor.fetchone())
            todo['completed'] = bool(todo['completed'])
            todo['createdAt'] = todo['created_at']
            return todo

    def delete_todo(self, todo_id, user_id):
        with self.get_connection() as conn:
            conn.execute("DELETE FROM todos WHERE id = ? AND user_id = ?", (todo_id, user_id))
            conn.commit()
        return True
