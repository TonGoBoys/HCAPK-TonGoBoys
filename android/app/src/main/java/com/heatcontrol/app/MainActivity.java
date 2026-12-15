package com.heatcontrol.app;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;

import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final int BACKGROUND = Color.parseColor("#101010");

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Keep the app clear of the status bar, navigation bar, cutouts and keyboard
        // (Android 15 draws apps edge-to-edge, which otherwise hides content under them).
        getWindow().getDecorView().setBackgroundColor(BACKGROUND);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView())
                .setAppearanceLightStatusBars(false);
        WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView())
                .setAppearanceLightNavigationBars(false);

        View content = findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(content);

        // Back button: step out of the current screen inside the app instead of quitting.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                final WebView webView = getBridge().getWebView();
                webView.evaluateJavascript(
                        "(function(){return !!(window.hcHandleBack && window.hcHandleBack());})()",
                        value -> {
                            if (!"true".equals(value)) {
                                // Already on the main menu: send the app to the background so
                                // settings and selections are kept, rather than closing it.
                                moveTaskToBack(true);
                            }
                        });
            }
        });
    }
}
