import { useMemo, useState } from 'react';
import { View, Text, Alert, ActivityIndicator } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import Button from '../ui/Button';
import { useTheme } from '../../hooks/useTheme';
import { fonts } from '../../theme/typography';
import type { StatsData } from '../../services/statisticsService';
import { buildReport, reportHTML } from '../../utils/seasonReport';
type Props = {
  data: StatsData;
  selected: number | null;
  start: string;
  end: string;
};
export default function SeasonReport({ data, selected, start, end }: Props) {
  const { colors: c } = useTheme();
  const [busy, setBusy] = useState(false);
  const [show, toggle] = useState(false);
  const report = useMemo(
    () => buildReport(data, selected, start, end),
    [data, selected, start, end],
  );
  async function exportPDF() {
    if (busy) return;
    setBusy(true);
    try {
      const html = reportHTML(report);
      if (await Sharing.isAvailableAsync()) {
        const { uri } = await Print.printToFileAsync({
          html,
          width: 595,
          height: 842,
        });
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: 'Talon season report',
        });
      } else await Print.printAsync({ html });
    } catch {
      Alert.alert(
        'Export interrupted',
        'Try again or check that a PDF sharing or printing app is available.',
      );
    } finally {
      setBusy(false);
    }
  }
  const title = { fontFamily: fonts.heading, fontSize: 21, color: c.text };
  const small = {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: c.textSecondary,
  };
  return (
    <>
      <Text style={title}>Season report</Text>
      <Text style={small}>
        {report.period} · {report.pages[0]?.name}
      </Text>
      <Button
        variant="secondary"
        title={show ? 'Close preview' : 'Preview report'}
        onPress={() => toggle(!show)}
      />
      {show &&
        report.pages.map((p, i) => (
          <View
            key={i}
            style={{
              gap: 9,
              paddingTop: 12,
              borderTopWidth: 1,
              borderColor: c.border,
            }}
          >
            <Text style={title}>{p.name}</Text>
            {p.sections.map((s) => (
              <View key={s.title} style={{ gap: 6 }}>
                <Text
                  style={{
                    fontFamily: fonts.semiBold,
                    color: c.primary,
                    fontSize: 16,
                  }}
                >
                  {s.title}
                </Text>
                {s.rows.map(([label, value], j) => (
                  <View
                    key={j}
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: 6,
                    }}
                  >
                    <Text style={small}>{label}</Text>
                    <Text style={{ ...small, color: c.text }}>{value}</Text>
                  </View>
                ))}
              </View>
            ))}
            <Text style={small}>{p.note}</Text>
          </View>
        ))}
      {busy ? (
        <ActivityIndicator color={c.primary} />
      ) : (
        <Button title="Export PDF" variant="primary" onPress={exportPDF} />
      )}
    </>
  );
}
