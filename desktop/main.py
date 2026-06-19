"""
Desktop Entrypoint Script for pywebview Habit Tracker
Handles window lifecycle, IPC initialization, and resource routing.
"""

import os
import sys
import webview
from api import Api

def get_entrypoint():
    """
    Decides whether to mount standard development URL (npm run dev)
    or standard production HTML bundle in Compiled output.
    """
    # Check if we are running in PyInstaller compiled single executable bundle mode
    if getattr(sys, 'frozen', False):
        # Bundled executable path
        base_dir = sys._MEIPASS
        static_html = os.path.join(base_dir, 'dist', 'index.html')
        if os.path.exists(static_html):
            return static_html
        return 'dist/index.html' # Default distribution folder fallback
    
    # Check for custom local debug flag (if Vite development server is active)
    debug_mode = os.environ.get("HT_DEBUG", "false").lower() == "true"
    if debug_mode:
        return 'http://localhost:3000' # Vite hot-reloading pipeline
        
    # Standard local preview folder references
    if os.path.exists('dist/index.html'):
        return 'dist/index.html'
    return '../dist/index.html'

def main():
    # 1. Initialize API Exposed bridge
    api_instance = Api()

    # 2. Configure Pywebview Native OS Window
    entrypoint = get_entrypoint()
    window_title = "Desktop Habit Tracker"

    window = webview.create_window(
        title=window_title,
        url=entrypoint,
        js_api=api_instance,
        width=1200,
        height=800,
        min_size=(1020, 640),
        resizable=True,
        background_color='#000000' # Suppress initial layout frames flickers
    )

    # 3. Start Native Window Message Loop
    # Set debug=True if HT_DEBUG is enabled to output developer console errors inside the native wrapper
    debug_enabled = os.environ.get("HT_DEBUG", "false").lower() == "true"
    webview.start(debug=debug_enabled)

if __name__ == '__main__':
    main()
