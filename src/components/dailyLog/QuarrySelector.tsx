import FoodIllustration from '../FoodIllustration';
import { getFoodIllustration } from '../../utils/formatFood';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import { Check, Minus, Plus } from 'lucide-react-native';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';
import { createQuarrySpecies } from '../../services/quarryService';
import type { QuarrySpecies } from '../../types';
import FormInput from '../ui/FormInput';
import Button from '../ui/Button';

const names = [
  'rabbit',
  'hare',
  'pheasant',
  'pigeon',
  'crow',
  'magpie',
  'duck',
];
function cell(name: string) {
  const key = name.trim().toLowerCase();
  if (key === 'wood pigeon' || key === 'woodpigeon') return 3;
  const index = names.indexOf(key);
  return index < 0 ? 7 : index;
}

export function QuarryIllustration({
  name,
  size = 56,
}: {
  name: string;
  size?: number;
}) {
  const animal = getFoodIllustration(name);
  if (animal === 'mouse' || animal === 'rat' || animal === 'frog')
    return <FoodIllustration food={animal} size={size} />;
  const index = cell(name);
  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image
        accessible={false}
        source={require('../../../assets/illustrations/quarry.png')}
        resizeMode="stretch"
        style={{
          position: 'absolute',
          width: size * 4,
          height: size * 2,
          left: -(index % 4) * size,
          top: -Math.floor(index / 4) * size,
        }}
      />
    </View>
  );
}

type Props = {
  species: QuarrySpecies[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  quantity: number;
  onQuantityChange: (value: number) => void;
  onSpeciesAdded: () => Promise<void>;
  disabled?: boolean;
};

export default function QuarrySelector({
  species,
  selectedId,
  onSelect,
  quantity,
  onQuantityChange,
  onSpeciesAdded,
  disabled = false,
}: Props) {
  const { colors } = useTheme();
  const db = useSQLiteContext();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const locked = disabled || saving;

  async function addSpecies() {
    if (!name.trim() || locked) return;
    setSaving(true);
    setError('');
    try {
      const id = await createQuarrySpecies(db, {
        name: name.trim(),
        isActive: true,
      });
      onSelect(id);
      setName('');
      setAdding(false);
      await onSpeciesAdded();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to add species.');
    } finally {
      setSaving(false);
    }
  }

  const choices = [...species].sort((a, b) => cell(a.name) - cell(b.name));
  return (
    <View style={{ gap: 14 }}>
      <Text style={[s.title, { color: colors.text }]}>Quarry</Text>
      <View style={s.grid}>
        {[...choices, null].map((item) => {
          const active = item ? !adding && item.id === selectedId : adding;
          return (
            <Pressable
              key={item?.id ?? 'other'}
              accessibilityRole={item ? 'radio' : 'button'}
              accessibilityState={{ selected: active, disabled: locked }}
              disabled={locked}
              onPress={() => {
                setError('');
                setAdding(!item);
                if (item) onSelect(item.id);
              }}
              style={[
                s.tile,
                {
                  backgroundColor: active
                    ? colors.primaryLight
                    : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              {active && (
                <Check size={15} color={colors.primary} style={s.tick} />
              )}
              <QuarryIllustration name={item?.name ?? 'Other'} />
              <Text style={[s.label, { color: colors.text }]}>
                {item?.name ?? 'Other'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {adding && (
        <View style={{ gap: 10 }}>
          <FormInput
            label="New species"
            placeholder="Species name"
            value={name}
            onChangeText={(value) => {
              setName(value);
              setError('');
            }}
            editable={!locked}
            error={error}
            maxLength={60}
          />
          <Button
            title="Add species"
            icon={Plus}
            onPress={addSpecies}
            disabled={locked || !name.trim()}
            loading={saving}
          />
          <Button
            title="Cancel"
            variant="secondary"
            disabled={locked}
            onPress={() => setAdding(false)}
          />
        </View>
      )}
      {!adding && selectedId !== null && (
        <View style={s.row}>
          <Text style={[s.title, { color: colors.text, flex: 1 }]}>
            Quantity
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Decrease quantity"
            disabled={locked || quantity <= 1}
            onPress={() => onQuantityChange(Math.max(1, quantity - 1))}
            style={[
              s.control,
              {
                backgroundColor: colors.primaryLight,
                opacity: quantity <= 1 ? 0.4 : 1,
              },
            ]}
          >
            <Minus size={20} color={colors.primary} />
          </Pressable>
          <Text
            accessibilityLiveRegion="polite"
            style={[s.count, { color: colors.text }]}
          >
            {quantity}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Increase quantity"
            disabled={locked}
            onPress={() => onQuantityChange(quantity + 1)}
            style={[s.control, { backgroundColor: colors.primaryLight }]}
          >
            <Plus size={20} color={colors.primary} />
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: 19 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    columnGap: '2%',
    rowGap: 10,
  },
  tile: {
    width: '32%',
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 14,
    padding: 4,
    paddingTop: 16,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  tick: { position: 'absolute', right: 5, top: 4 },
  label: { fontFamily: fonts.medium, fontSize: 12, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  control: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: {
    minWidth: 28,
    textAlign: 'center',
    fontFamily: fonts.semiBold,
    fontSize: 19,
  },
});
