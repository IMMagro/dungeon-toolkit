package com.dungeon_toolkit;

import android.os.Bundle;
import android.webkit.WebView;
import android.print.PrintManager;
import android.print.PrintDocumentAdapter;
import android.print.PrintAttributes;
import android.content.Context;
import android.webkit.JavascriptInterface;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Aggiungi un'interfaccia JavaScript nativa per consentire la stampa della WebView
        final WebView webView = getBridge().getWebView();
        if (webView != null) {
            webView.addJavascriptInterface(new Object() {
                @JavascriptInterface
                public void print() {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                            PrintDocumentAdapter printAdapter = webView.createPrintDocumentAdapter("Dungeon Toolkit Sheet");
                            if (printManager != null) {
                                printManager.print("Dungeon Toolkit Sheet", printAdapter, new PrintAttributes.Builder().build());
                            }
                        }
                    });
                }
            }, "NativePrint");
        }
    }
}
