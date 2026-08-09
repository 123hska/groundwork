/**
 * USA wildfire incidents map (NIFC layer via ArcGIS REST).
 */

import { Stack } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { wildfireMapHtml } from '@/maps/wildfireMapHtml';
import { colors } from '@/theme';

export default function WildfiresScreen() {
  const t = useT();
  const html = wildfireMapHtml();

  return (
    <Screen style={styles.root}>
      <Stack.Screen options={{ title: t('Fire incidents in USA') }} />
      <View style={styles.frame}>
        {Platform.OS === 'web' ? (
          <iframe
            srcDoc={html}
            title={t('Fire incidents in USA')}
            sandbox="allow-scripts allow-same-origin"
            style={{ border: 'none', width: '100%', height: '100%', flex: 1, minHeight: 400 }}
          />
        ) : (
          <WebView
            source={{ html }}
            originWhitelist={['*']}
            style={styles.web}
            javaScriptEnabled
            domStorageEnabled
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  frame: { flex: 1, minHeight: 400, backgroundColor: colors.surfaceMuted },
  web: { flex: 1 },
});
