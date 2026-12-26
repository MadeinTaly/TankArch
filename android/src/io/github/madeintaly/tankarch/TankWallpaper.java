package io.github.madeintaly.tankarch;

import android.app.Presentation;
import android.content.Context;
import android.hardware.display.DisplayManager;
import android.hardware.display.VirtualDisplay;
import android.service.wallpaper.WallpaperService;
import android.view.SurfaceHolder;
import android.view.WindowManager;
import android.webkit.WebView;

/** The tank behind the icons: the page is shown on a virtual display that ends on the surface of the wallpaper. */
public final class TankWallpaper extends WallpaperService {
    @Override public Engine onCreateEngine() { return new Tank(); }

    private final class Tank extends Engine {
        private VirtualDisplay display;
        private Presentation window;
        private WebView web;

        @Override public void onSurfaceChanged(SurfaceHolder holder, int format, int width, int height) {
            close();
            display = ((DisplayManager) getSystemService(Context.DISPLAY_SERVICE)).createVirtualDisplay("tank", width, height,
                    getResources().getDisplayMetrics().densityDpi, holder.getSurface(), DisplayManager.VIRTUAL_DISPLAY_FLAG_OWN_CONTENT_ONLY);
            if (display == null) return;
            window = new Presentation(TankWallpaper.this, display.getDisplay(), android.R.style.Theme_Material_NoActionBar_Fullscreen);
            window.getWindow().setType(WindowManager.LayoutParams.TYPE_PRIVATE_PRESENTATION);
            web = Page.open(window.getContext(), "#wallpaper");
            window.setContentView(web);
            try { window.show(); } catch (WindowManager.InvalidDisplayException e) { close(); return; }
            onVisibilityChanged(isVisible());
        }
        // Nothing is drawn while an app covers it or the screen is off: this is what saves the battery.
        @Override public void onVisibilityChanged(boolean visible) {
            if (web == null) return;
            if (visible) web.onResume(); else web.onPause();
            web.evaluateJavascript("window.tankPaused=" + !visible + ";window.tankChanged&&window.tankChanged()", null);
        }
        @Override public void onSurfaceDestroyed(SurfaceHolder holder) { close(); super.onSurfaceDestroyed(holder); }
        @Override public void onDestroy() { close(); super.onDestroy(); }

        private void close() {
            if (window != null) window.dismiss();
            if (web != null) web.destroy();
            if (display != null) display.release();
            window = null; web = null; display = null;
        }
    }
}
