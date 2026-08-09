/**
 * California major-reservoir conditions from CDEC (California Data Exchange Center).
 * @see https://cdec.water.ca.gov/resapp/RescondMain
 */

import { Stack } from 'expo-router';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { Screen } from '@/components/ui';
import { useT } from '@/i18n';
import { colors, spacing, type } from '@/theme';

export const CDEC_RESERVOIR_URL = 'https://cdec.water.ca.gov/resapp/RescondMain';

export default function ReservoirsScreen() {
  const t = useT();

  return (
    <Screen style={styles.root}>
      <Stack.Screen options={{ title: t('CA reservoir levels') }} />
      <View style={styles.frame}>
        {Platform.OS === 'web' ? (
          <iframe
            src={CDEC_RESERVOIR_URL}
            title={t('CA reservoir levels')}
            style={{ border: 'none', width: '100%', height: '100%', flex: 1, minHeight: 400 }}
          />
        ) : (
          <WebView source={{ uri: CDEC_RESERVOIR_URL }} style={styles.web} />
        )}
      </View>
      <Pressable
        accessibilityRole="link"
        onPress={() => Linking.openURL(CDEC_RESERVOIR_URL)}
        style={styles.sourceLink}
      >
        <Text style={styles.sourceText}>{t('Open on cdec.water.ca.gov')}</Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  frame: { flex: 1, minHeight: 400, backgroundColor: colors.surfaceMuted },
  web: { flex: 1 },
  sourceLink: {
    padding: spacing.md,
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  sourceText: { ...type.caption, color: colors.accent, textDecorationLine: 'underline' },
});
