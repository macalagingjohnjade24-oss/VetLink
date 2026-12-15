import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { AppHeader } from '../../components/AppHeader';
import { AppText } from '../../components/AppText';
import { BookingStep } from '../../components/BookingStep';
import { Button } from '../../components/Button';
import { HelpNote } from '../../components/HelpNote';
import { Screen } from '../../components/Screen';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { useBooking } from '../../context/BookingContext';
import type { Clinic } from '../../data/mockClinics';
import { clinicService } from '../../services/clinicService';
import { errorMessage } from '../../utils/errors';
import { colors, radii, spacing } from '../../theme';
import type { BookingsScreenProps, TabParamList } from '../../navigation/types';

/** PO-23 Select Veterinary Clinic */
export function SelectClinicScreen({ navigation, route }: BookingsScreenProps<'BookingSelectClinic'>) {
  const { draft, updateDraft } = useBooking();
  const preselected = route.params?.clinicId;
  const preselectedService = route.params?.serviceId;
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (preselected) updateDraft({ clinicId: preselected, serviceId: preselectedService ?? null });
    // Only seed the draft when the screen is opened with a clinic from the locator.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselected, preselectedService]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setClinics(await clinicService.list());
    } catch (err) {
      setClinics([]);
      setError(errorMessage(err, 'We couldn’t load the clinic list.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openClinicDetails = (clinicId: string) =>
    navigation
      .getParent<BottomTabNavigationProp<TabParamList>>()
      ?.navigate('ClinicsTab', { screen: 'ClinicDetails', params: { clinicId } });

  return (
    <Screen contentStyle={styles.content}>
      <AppHeader title="Select Veterinary Clinic" />

      <BookingStep step={1} />
      <AppText variant="display">Choose your clinic</AppText>
      <AppText variant="body" color={colors.text.secondary}>
        You can pick a different clinic at any point before confirming.
      </AppText>

      {loading ? <LoadingState label="Loading clinics…" /> : null}

      {!loading && error ? (
        <ErrorState title="We couldn’t load clinics" message={error} onRetry={() => void load()} />
      ) : null}

      {!loading && !error && clinics.length === 0 ? (
        <EmptyState
          icon="business-outline"
          title="No clinics available yet"
          message="Registered clinics appear here after their application is approved."
        />
      ) : null}

      {!loading && !error && clinics.map((clinic) => {
        const selected = draft.clinicId === clinic.id;
        return (
          <View key={clinic.id} style={[styles.clinicCard, selected && styles.clinicCardSelected]}>
            <View style={styles.clinicHead}>
              <View style={styles.flex}>
                <AppText variant="cardTitle">{clinic.name}</AppText>
                <AppText variant="caption">
                  {clinic.area} · {clinic.distanceKm.toFixed(1)} km away
                </AppText>
              </View>
              {selected ? (
                <AppText variant="badge" color={colors.text.brand}>
                  SELECTED
                </AppText>
              ) : null}
            </View>
            <View style={styles.serviceRow}>
              <AppText variant="caption" color={colors.text.brand} style={styles.flex}>
                {clinic.services
                  .slice(0, 2)
                  .map((service) => service.name.replace(' consultation', ''))
                  .join('  ·  ')}
              </AppText>
              <Pressable hitSlop={6} onPress={() => openClinicDetails(clinic.id)}>
                <AppText variant="caption" color={colors.text.brand}>
                  View Details →
                </AppText>
              </Pressable>
            </View>
            <Button
              label={selected ? 'Selected' : 'Select Clinic'}
              variant={selected ? 'secondary' : 'primary'}
              size="sm"
              fullWidth={false}
              onPress={() => {
                updateDraft({ clinicId: clinic.id });
                navigation.navigate('BookingSelectPet');
              }}
            />
          </View>
        );
      })}

      <HelpNote>Clinic availability is confirmed by the clinic once your request is sent.</HelpNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.md, paddingBottom: spacing.xxxl },
  clinicCard: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.card,
  },
  clinicCardSelected: { borderColor: colors.brand.primary },
  clinicHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
});
