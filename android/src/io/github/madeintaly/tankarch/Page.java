package io.github.madeintaly.tankarch;

import android.content.Context;
import android.graphics.Color;
import android.net.Uri;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** The page of the repository, served from the APK. The app has no Internet permission. */
final class Page {
    // Modules do not load from file://. This name is never looked up: every request is answered here.
    private static final String HOST = "tankarch.invalid";
    private static final Map<String, String> TYPES = new HashMap<>();
    static {
        TYPES.put("html", "text/html"); TYPES.put("js", "text/javascript"); TYPES.put("css", "text/css"); TYPES.put("svg", "image/svg+xml");
        TYPES.put("webp", "image/webp"); TYPES.put("woff2", "font/woff2"); TYPES.put("glb", "model/gltf-binary");
    }

    static WebView open(Context context, String hash) {
        WebView web = new WebView(context);
        web.setBackgroundColor(Color.rgb(10, 18, 48));
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.setWebChromeClient(new WebChromeClient()); // without it the page cannot ask for a confirmation
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if ("blob".equals(url.getScheme()) || "data".equals(url.getScheme())) return null;
                String path = url.getPath() == null || url.getPath().length() < 2 ? "index.html" : url.getPath().substring(1);
                String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
                try {
                    if (HOST.equals(url.getHost())) return new WebResourceResponse(type == null ? "application/octet-stream" : type, "utf-8", context.getAssets().open("www/" + path));
                } catch (IOException missing) { /* answered below */ }
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) { return !HOST.equals(request.getUrl().getHost()); }
        });
        web.loadUrl("https://" + HOST + "/" + hash);
        return web;
    }
    private Page() { }
}
