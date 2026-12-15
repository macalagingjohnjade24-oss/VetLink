import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppHeader } from '../../components/AppHeader';
import { AppText } from '../../components/AppText';
import { LinkButton } from '../../components/LinkButton';
import { Button } from '../../components/Button';
import { ClinicPhotoCard } from '../../components/ClinicPhotoCard';
import { Screen } from '../../components/Screen';
import { SearchField } from '../../components/SearchField';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import type { Clinic } from '../../data/mockClinics';
import { clinicService } from '../../services/clinicService';
import { errorMessage } from '../../utils/errors';
import { colors, radii, spacing } from '../../theme';
import type { ClinicsScreenProps } from '../../navigation/types';

/** PO-15 Clinic Discovery */
export function ClinicDiscoveryScreen({ navigation }: ClinicsScreenProps<'ClinicDiscovery'>) {
  const [query, setQuery] = useState('');
  const [nearby, setNearby] = useState<Clinic[]>([]);
  const [featured, setFeatured] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [near, feat] = await Promise.all([clinicService.nearby(), clinicService.featured()]);
      setNearby(near);
      setFeatured(feat);
    } catch (err) {
      setNearby([]);
      setFeatured([]);
      setError(errorMessage(err, 'We couldn’t load the clinic list.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openSearch = () =>
    navigation.navigate('ClinicSearchResults', { query: query.trim() || undefined });

  return (
    <Screen contentStyle={styles.content}>
      <AppHeader title="Clinic Discovery" showBack={false} />

      <View style={styles.locationChip}>
        <Ionicons name="location-outline" size={14} color={colors.text.brand} />
        <AppText variant="bodyStrong">Makati City, Metro Manila</AppText>
      </View>

      <AppText variant="display">Good care, close by</AppText>
      <AppText variant="body" color={colors.text.secondary}>
        Find a trusted team for your pet.
      </AppText>

      <AppText variant="label" style={styles.label}>
        Search clinics
      </AppText>
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder="Search by clinic or service"
        onSubmit={openSearch}
      />

      <View style={styles.viewRow}>
        <AppText variant="bodyStrong">List view</AppText>
        <LinkButton label="Map view" icon="map-outline" fullWidth={false} onPress={() => navigation.navigate('MapView')} />
        <LinkButton
          label="Filters"
          icon="options-outline"
          fullWidth={false}
          onPress={() => navigation.navigate('FilterSort', { returnTo: 'ClinicSearchResults' })}
        />
      </View>

      <Button
        label="Filter clinics"
        variant="secondary"
        icon="options-outline"
        onPress={() => navigation.navigate('FilterSort', { returnTo: 'ClinicSearchResults' })}
      />

      {loading ? <LoadingState label="Finding clinics near you…" /> : null}

      {!loading && error ? (
        <ErrorState title="We couldn’t load clinics" message={error} onRetry={() => void load()} />
      ) : null}

      {!loading && !error && nearby.length === 0 && featured.length === 0 ? (
        <EmptyState
          icon="business-outline"
          title="No clinics yet"
          message="Registered clinics appear here after their application is approved."
        />
      ) : null}

      {!loading && !error && (nearby.length > 0 || featured.length > 0) ? (
        <>
          <AppText variant="screenTitle">Nearby clinics</AppText>
          {nearby.map((clinic) => (
            <ClinicPhotoCard
              key={clinic.id}
              clinic={clinic}
              onPress={() => navigation.navigate('ClinicDetails', { clinicId: clinic.id })}
            />
          ))}

          {featured.length ? (
            <>
              <AppText variant="screenTitle" style={styles.sectionGap}>
                Featured clinic
              </AppText>
              {featured.map((clinic) => (
                <ClinicPhotoCard
                  key={clinic.id}
                  clinic={clinic}
                  onPress={() => navigation.navigate('ClinicDetails', { clinicId: clinic.id })}
                />
              ))}
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.sm, paddingBottom: spacing.xxxl },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface.tint,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  label: { marginTop: spacing.sm },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: spacing.lg,
    rowGap: spacing.sm,
    marginVertical: spacing.xs,
  },
  sectionGap: { marginTop: spacing.md },
});
