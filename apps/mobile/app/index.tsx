/**
 * Signed-in hub: the properties you have added. Signed-out visitors go to `/home`.
 */

import { Link, Redirect, Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { api } from '@/api/client';
import type { FhszClass, Property } from '@/api/types';
import { Button, Card, ErrorNote, Loading, Screen, ZoneBadge } from '@/components/ui';
import { useT } from '@/i18n';
import { useSession } from '@/session';
import { colors, fonts, spacing, type } from '@/theme';

export default function IndexScreen() {
  const { credentials, loading: sessionLoading } = useSession();
  const router = useRouter();
  const [properties, setProperties] = useState<Property[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    if (!credentials) return;
    setError(null);
    api
      .listProperties(credentials)
      .then(setProperties)
      .catch((e: Error) => setError(e.message))
      .finally(() => setRefreshing(false));
  }, [credentials]);

  useFocusEffect(load);

  const t = useT();

  if (sessionLoading) return <Loading />;

  if (!credentials) {
    return <Redirect href="/home" />;
  }

  if (error) {
    return (
      <Screen style={styles.padded}>
        <ErrorNote message={error} onRetry={load} />
      </Screen>
    );
  }

  if (!properties) return <Loading label={t('Loading your properties')} />;

  return (
    <Screen>
      <Stack.Screen
        options={{
          headerTitleAlign: 'left',
          headerTitle: () => (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Groundwork"
              onPress={() => router.push('/home')}
              hitSlop={8}
            >
              <Text style={styles.brandTitle}>Groundwork</Text>
            </Pressable>
          ),
          headerRight: () => (
            <Pressable onPress={() => router.push('/settings')} hitSlop={12}>
              <Text style={styles.gear}>⚙︎</Text>
            </Pressable>
          ),
        }}
      />
      <FlatList
        contentContainerStyle={styles.list}
        data={properties}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.accent}
          />
        }
        ListHeaderComponent={
          properties.length > 0 ? (
            <Text style={[type.overline, styles.listOverline]}>{t('Your properties')}</Text>
          ) : null
        }
        ListEmptyComponent={
          <Card>
            <Text style={type.heading}>{t('No properties yet')}</Text>
            <Text style={styles.body}>
              {t(
                'Add your address and we will look up its fire hazard zone, then walk you through photographing the yard.',
              )}
            </Text>
          </Card>
        }
        ListFooterComponent={
          <Link href="/properties/new" asChild>
            <Button title={t('Add a property')} onPress={() => router.push('/properties/new')} />
          </Link>
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/properties/${item.id}`)}>
            {({ pressed }) => (
              <Card style={pressed ? styles.cardPressed : undefined}>
                <View style={styles.cardRow}>
                  <View style={[styles.cardRail, { backgroundColor: railColor(item.geo.fhsz) }]} />
                  <View style={styles.cardBody}>
                    <Text style={type.heading}>{item.label ?? item.address}</Text>
                    {item.label ? <Text style={styles.body}>{item.address}</Text> : null}
                    <View style={styles.badgeRow}>
                      <ZoneBadge fhsz={item.geo.fhsz} />
                    </View>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Card>
            )}
          </Pressable>
        )}
      />
    </Screen>
  );
}

function railColor(fhsz: FhszClass): string {
  switch (fhsz) {
    case 'very_high':
      return colors.critical;
    case 'high':
      return colors.high;
    case 'moderate':
      return colors.moderate;
    case 'non_wildland':
      return colors.low;
    default:
      return colors.border;
  }
}

const styles = StyleSheet.create({
  padded: { padding: spacing.lg },
  list: { padding: spacing.lg, maxWidth: 720, width: '100%', alignSelf: 'center' },
  listOverline: { color: colors.textMuted, marginBottom: spacing.md },
  body: { ...type.body, color: colors.textMuted, marginTop: spacing.xs },
  badgeRow: { marginTop: spacing.sm, flexDirection: 'row' },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardRail: {
    alignSelf: 'stretch',
    width: 4,
    borderRadius: 2,
  },
  cardBody: { flex: 1 },
  cardPressed: { opacity: 0.9 },
  chevron: { fontSize: 28, color: colors.textMuted, fontWeight: '300' },
  gear: { fontSize: 22, color: colors.text },
  brandTitle: { fontFamily: fonts.display, fontSize: 19, color: colors.text },
});
