package vn.rearpet.assistant;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Hiện giao diện web đóng gói trong ứng dụng; dùng chung cho cả hai màn hình. */
public abstract class WebActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ORIGIN = "https://" + HOST + "/";
    private static final String KEY_PAGE = "https://aistudio.google.com/apikey";

    protected WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (!HOST.equals(request.getUrl().getHost())) return null;
                String path = request.getUrl().getPath();
                String name = path == null || path.equals("/") ? "index.html" : path.substring(1);
                try {
                    return new WebResourceResponse(mimeType(name), "utf-8", getAssets().open(name));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                            new ByteArrayInputStream(new byte[0]));
                }
            }

            // Không cho rời khỏi trang của ứng dụng, vì trang này đọc được API key.
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !HOST.equals(request.getUrl().getHost());
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                boolean ours = ORIGIN.equals(request.getOrigin().toString());
                boolean allowed = checkSelfPermission(Manifest.permission.RECORD_AUDIO)
                        == PackageManager.PERMISSION_GRANTED;
                for (String r : request.getResources()) {
                    if (ours && allowed && PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(r)) {
                        request.grant(new String[] {r});
                        return;
                    }
                }
                request.deny();
            }
        });

        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        setContentView(web);
    }

    protected void load(String query) {
        web.loadUrl(ORIGIN + "index.html" + query);
    }

    /** Chỉ màn hình chính mới mở được màn hình sau. */
    protected String openRear(boolean darkenFront) {
        return "";
    }

    // Chỉ mở đúng một địa chỉ cố định bằng trình duyệt của máy.
    private void openKeyPage() {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(KEY_PAGE)));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, Strings.get(this, "noBrowser", KEY_PAGE), Toast.LENGTH_LONG).show();
        }
    }

    /** Chỉ màn hình sau mới có gì để đóng. */
    protected void closeRear() {}

    private static String mimeType(String name) {
        if (name.endsWith(".html")) return "text/html";
        if (name.endsWith(".js")) return "text/javascript";
        if (name.endsWith(".css")) return "text/css";
        return "application/octet-stream";
    }

    public class Bridge {
        @JavascriptInterface
        public String getKey() {
            return SecretStore.load(WebActivity.this);
        }

        @JavascriptInterface
        public void setKey(String value) {
            SecretStore.save(WebActivity.this, value);
        }

        @JavascriptInterface
        public String openRear(boolean darkenFront) {
            return WebActivity.this.openRear(darkenFront);
        }

        // Ngôn ngữ hệ thống thật của máy; navigator.language trong WebView có thể khác.
        @JavascriptInterface
        public String systemLanguage() {
            return getResources().getConfiguration().getLocales().get(0).getLanguage();
        }

        @JavascriptInterface
        public void setLanguage(String lang) {
            Strings.setLanguage(WebActivity.this, lang);
        }

        @JavascriptInterface
        public void openKeyPage() {
            runOnUiThread(WebActivity.this::openKeyPage);
        }

        @JavascriptInterface
        public void closeRear() {
            runOnUiThread(WebActivity.this::closeRear);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
