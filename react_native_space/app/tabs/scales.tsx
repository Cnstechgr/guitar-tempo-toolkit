import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SegmentedButtons } from 'react-native-paper';
import Svg, { Rect, Line, Circle, Text as SvgText, G } from 'react-native-svg';
import { useSettings } from '@/context/SettingsContext';
import { SCALE_TYPES, INTERVAL_LABELS, getScaleNotesOnFretboard, POSITION_RANGES, STANDARD_TUNING_MIDI } from '@/constants/scales';
import { OPEN_CHORDS, generateBarreChord } from '@/constants/chords';
import { FontFamilies, Spacing, Radii, NOTE_NAMES, NOTE_NAMES_FLAT, type Palette } from '@/constants/theme';
import { loadScaleView, saveScaleView, DEFAULT_SCALE_VIEW } from '@/services/storage';
import type { ChordVoicing } from '@/types';

type Segment = 'scales' | 'chords';
const ROOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const FLAT_KEYS = new Set([1, 3, 6, 8, 10]); // Db, Eb, Gb, Ab, Bb use flats

export default function ScalesScreen() {
  const { palette, settings } = useSettings();
  const { width: screenWidth } = useWindowDimensions();
  const [segment, setSegment] = useState<Segment>('scales');

  // Scale state
  const [root, setRoot] = useState(DEFAULT_SCALE_VIEW.root);
  const [scaleType, setScaleType] = useState(DEFAULT_SCALE_VIEW.scaleType);
  const [labelMode, setLabelMode] = useState<'notes' | 'intervals'>(DEFAULT_SCALE_VIEW.labelMode);
  const [position, setPosition] = useState(DEFAULT_SCALE_VIEW.position);
  const [showRootMenu, setShowRootMenu] = useState(false);
  const [showScaleMenu, setShowScaleMenu] = useState(false);

  // Chord state
  const [chordCategory, setChordCategory] = useState<'open' | 'barre'>('open');
  const [barreRoot, setBarreRoot] = useState(0);
  const [barreQuality, setBarreQuality] = useState<'Major' | 'Minor' | '7th'>('Major');
  const [selectedChord, setSelectedChord] = useState<ChordVoicing | null>(null);

  useEffect(() => {
    loadScaleView().then((sv) => {
      setRoot(sv.root);
      setScaleType(sv.scaleType);
      setLabelMode(sv.labelMode);
      setPosition(sv.position);
    });
  }, []);

  const useFlats = FLAT_KEYS.has(root);
  const rootName = useFlats ? NOTE_NAMES_FLAT[root] : NOTE_NAMES[root];
  const names = useFlats ? NOTE_NAMES_FLAT : NOTE_NAMES;

  const scaleDef = SCALE_TYPES.find((s) => s.name === scaleType) ?? SCALE_TYPES[0]!;
  const scaleNotes = useMemo(() =>
    getScaleNotesOnFretboard(root, scaleDef.intervals),
    [root, scaleDef.intervals]
  );

  const posRange = POSITION_RANGES.find((p) => p.label === position) ?? POSITION_RANGES[5]!;
  const filteredNotes = scaleNotes.filter((n) => n.fret >= posRange.min && n.fret <= posRange.max);

  // Formula line
  const scaleNoteNames = scaleDef.intervals.map((i) => names[(root + i) % 12]);
  const intervalLabels = scaleDef.intervals.map((i) => INTERVAL_LABELS[i] ?? '?');

  // Barre chords
  const barreChords = useMemo(() => {
    const eShape = generateBarreChord(NOTE_NAMES[barreRoot] ?? 'C', barreQuality, 'E-shape');
    const aShape = generateBarreChord(NOTE_NAMES[barreRoot] ?? 'C', barreQuality, 'A-shape');
    return [eShape, aShape].filter((c): c is ChordVoicing => c !== null);
  }, [barreRoot, barreQuality]);

  // Set initial chord selection
  useEffect(() => {
    if (segment === 'chords' && !selectedChord) {
      setSelectedChord(OPEN_CHORDS[0] ?? null);
    }
  }, [segment]);

  const updateScale = useCallback((partial: Partial<typeof DEFAULT_SCALE_VIEW>) => {
    if (partial.root !== undefined) setRoot(partial.root);
    if (partial.scaleType !== undefined) setScaleType(partial.scaleType);
    if (partial.labelMode !== undefined) setLabelMode(partial.labelMode as 'notes' | 'intervals');
    if (partial.position !== undefined) setPosition(partial.position);
    saveScaleView({ root: partial.root ?? root, scaleType: partial.scaleType ?? scaleType, labelMode: partial.labelMode ?? labelMode, position: partial.position ?? position, practiceBpm: 80 });
  }, [root, scaleType, labelMode, position]);

  const s = makeStyles(palette);

  return (
    <SafeAreaView style={[s.container, { backgroundColor: palette.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Text style={s.title}>Scales & Chords</Text>

        <SegmentedButtons
          value={segment}
          onValueChange={(v) => setSegment(v as Segment)}
          buttons={[
            { value: 'scales', label: 'Scales' },
            { value: 'chords', label: 'Chords' },
          ]}
          style={{ marginBottom: Spacing.sm }}
        />

        {segment === 'scales' && (
          <View>
            {/* Selectors */}
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: Spacing.xs }}>
              <Pressable style={[s.chip, showRootMenu && { borderColor: palette.gold }]} onPress={() => setShowRootMenu(!showRootMenu)}>
                <Text style={[s.chipText, { color: showRootMenu ? palette.gold : palette.textSecondary }]}>{rootName}</Text>
              </Pressable>
              <Pressable style={[s.chip, showScaleMenu && { borderColor: palette.gold }]} onPress={() => setShowScaleMenu(!showScaleMenu)}>
                <Text style={[s.chipText, { color: showScaleMenu ? palette.gold : palette.textSecondary }]}>{scaleType}</Text>
              </Pressable>
              <Pressable
                style={[s.chip, { borderColor: palette.hairline }]}
                onPress={() => updateScale({ labelMode: labelMode === 'notes' ? 'intervals' : 'notes' })}
              >
                <Text style={[s.chipText, { color: palette.textSecondary }]}>{labelMode === 'notes' ? 'Notes' : 'Intervals'}</Text>
              </Pressable>
            </View>

            {showRootMenu && (
              <View style={[s.card, { marginBottom: Spacing.xs }]}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {ROOTS.map((r) => (
                    <Pressable
                      key={r}
                      style={[s.chip, root === r && { borderColor: palette.gold }]}
                      onPress={() => { updateScale({ root: r }); setShowRootMenu(false); }}
                    >
                      <Text style={[s.chipText, { color: root === r ? palette.gold : palette.textSecondary }]}>
                        {FLAT_KEYS.has(r) ? `${NOTE_NAMES[r]}/${NOTE_NAMES_FLAT[r]}` : NOTE_NAMES[r]}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {showScaleMenu && (
              <View style={[s.card, { marginBottom: Spacing.xs }]}>
                {SCALE_TYPES.map((st) => (
                  <Pressable
                    key={st.name}
                    style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: palette.hairline }}
                    onPress={() => { updateScale({ scaleType: st.name }); setShowScaleMenu(false); }}
                  >
                    <Text style={{ color: scaleType === st.name ? palette.gold : palette.text, fontSize: 15, fontFamily: FontFamilies.bodyRegular }}>
                      {st.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {/* Position chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.xs }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {POSITION_RANGES.map((p) => (
                  <Pressable
                    key={p.label}
                    style={[s.chip, position === p.label && { borderColor: palette.gold }]}
                    onPress={() => updateScale({ position: p.label })}
                  >
                    <Text style={[s.chipText, { color: position === p.label ? palette.gold : palette.textSecondary }]}>{p.label}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            {/* Fretboard */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <FretboardDiagram
                notes={filteredNotes}
                root={root}
                labelMode={labelMode}
                names={names}
                intervals={scaleDef.intervals}
                leftHanded={settings.leftHanded}
                palette={palette}
                minFret={posRange.min}
                maxFret={posRange.max}
              />
            </ScrollView>

            {/* Formula */}
            <View style={[s.card, { marginTop: Spacing.xs }]}>
              <Text style={{ color: palette.text, fontSize: 15, fontFamily: FontFamilies.bodySemiBold }}>
                {rootName} {scaleType}
              </Text>
              <Text style={{ color: palette.textSecondary, fontSize: 13, fontFamily: FontFamilies.bodyRegular }}>
                {scaleNoteNames.join(' · ')} · {intervalLabels.join(' ')}
              </Text>
            </View>
          </View>
        )}

        {segment === 'chords' && (
          <View>
            <SegmentedButtons
              value={chordCategory}
              onValueChange={(v) => setChordCategory(v as 'open' | 'barre')}
              buttons={[
                { value: 'open', label: 'Open' },
                { value: 'barre', label: 'Barre' },
              ]}
              style={{ marginBottom: Spacing.sm }}
            />

            {chordCategory === 'open' && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.sm }}>
                {OPEN_CHORDS.map((chord) => (
                  <Pressable
                    key={chord.name}
                    style={[
                      s.chordCard,
                      selectedChord?.name === chord.name && { borderColor: palette.gold },
                    ]}
                    onPress={() => setSelectedChord(chord)}
                  >
                    <MiniChordDiagram chord={chord} palette={palette} />
                    <Text style={{ color: palette.text, fontSize: 13, fontFamily: FontFamilies.bodySemiBold, textAlign: 'center' }}>
                      {chord.name}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            {chordCategory === 'barre' && (
              <View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: Spacing.xs }}>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    {ROOTS.map((r) => (
                      <Pressable
                        key={r}
                        style={[s.chip, barreRoot === r && { borderColor: palette.gold }]}
                        onPress={() => setBarreRoot(r)}
                      >
                        <Text style={[s.chipText, { color: barreRoot === r ? palette.gold : palette.textSecondary }]}>{NOTE_NAMES[r]}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
                <View style={{ flexDirection: 'row', gap: 6, marginBottom: Spacing.sm }}>
                  {(['Major', 'Minor', '7th'] as const).map((q) => (
                    <Pressable
                      key={q}
                      style={[s.chip, barreQuality === q && { borderColor: palette.gold }]}
                      onPress={() => setBarreQuality(q)}
                    >
                      <Text style={[s.chipText, { color: barreQuality === q ? palette.gold : palette.textSecondary }]}>{q}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {barreChords.map((chord) => (
                    <Pressable
                      key={chord.shape}
                      style={[
                        s.chordCard,
                        selectedChord?.shape === chord.shape && selectedChord?.root === chord.root && { borderColor: palette.gold },
                      ]}
                      onPress={() => setSelectedChord(chord)}
                    >
                      <MiniChordDiagram chord={chord} palette={palette} />
                      <Text style={{ color: palette.text, fontSize: 12, fontFamily: FontFamilies.bodyRegular, textAlign: 'center' }}>
                        {chord.name} · {chord.shape}
                      </Text>
                      <Text style={{ color: palette.textSecondary, fontSize: 11, fontFamily: FontFamilies.bodyRegular, textAlign: 'center' }}>
                        fret {chord.barreAt}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {/* Selected chord detail */}
            {selectedChord && (
              <View style={[s.card, { marginTop: Spacing.sm }]}>
                <Text style={{ color: palette.text, fontSize: 18, fontFamily: FontFamilies.bodySemiBold, marginBottom: 8 }}>
                  {selectedChord.name}
                </Text>
                <ChordDetail chord={selectedChord} palette={palette} leftHanded={settings.leftHanded} />
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ---- Fretboard Diagram ----
function FretboardDiagram({ notes, root, labelMode, names, intervals, leftHanded, palette, minFret, maxFret }: {
  notes: { string: number; fret: number; note: number; interval: number }[];
  root: number; labelMode: 'notes' | 'intervals';
  names: readonly string[]; intervals: number[];
  leftHanded: boolean; palette: Palette; minFret: number; maxFret: number;
}) {
  const fretCount = maxFret - minFret + 1;
  const stringSpacing = 20;
  const fretSpacing = 50;
  const paddingX = 30;
  const paddingY = 20;
  const svgWidth = fretCount * fretSpacing + paddingX * 2;
  const svgHeight = 5 * stringSpacing + paddingY * 2;
  const inlays = [3, 5, 7, 9, 12, 15];

  return (
    <Svg width={svgWidth} height={svgHeight} viewBox={`0 0 ${svgWidth} ${svgHeight}`}>
      {/* Fretboard background */}
      <Rect x={paddingX} y={paddingY - 5} width={fretCount * fretSpacing} height={5 * stringSpacing + 10} rx={4} fill={palette.fretboardWood} />

      {/* Frets */}
      {Array.from({ length: fretCount + 1 }).map((_, i) => {
        const x = leftHanded ? svgWidth - paddingX - i * fretSpacing : paddingX + i * fretSpacing;
        const fretNum = minFret + i;
        return (
          <G key={i}>
            <Line x1={x} y1={paddingY - 5} x2={x} y2={paddingY + 5 * stringSpacing + 5} stroke={palette.fretNickel} strokeWidth={fretNum === 0 ? 3 : 1} />
            <SvgText x={x} y={svgHeight - 2} fill={palette.textSecondary} fontSize={9} textAnchor="middle">{fretNum}</SvgText>
          </G>
        );
      })}

      {/* Inlays */}
      {inlays.filter((f) => f >= minFret && f <= maxFret).map((f) => {
        const fi = f - minFret;
        const x = leftHanded ? svgWidth - paddingX - fi * fretSpacing - fretSpacing / 2 : paddingX + fi * fretSpacing + fretSpacing / 2;
        const dots = f === 12 ? [2, 3.5] : [2.75];
        return dots.map((d, di) => (
          <Circle key={`${f}-${di}`} cx={x} cy={paddingY + (d - 0.5) * stringSpacing} r={3} fill={palette.textSecondary + '30'} />
        ));
      })}

      {/* Strings */}
      {Array.from({ length: 6 }).map((_, i) => {
        const y = paddingY + i * stringSpacing;
        const thickness = 1 + (5 - i) * 0.3;
        return <Line key={i} x1={paddingX} y1={y} x2={svgWidth - paddingX} y2={y} stroke={palette.textSecondary + '80'} strokeWidth={thickness} />;
      })}

      {/* Scale notes */}
      {notes.map((n, i) => {
        const fi = n.fret - minFret;
        let x: number;
        if (n.fret === minFret) {
          x = leftHanded ? svgWidth - paddingX : paddingX;
        } else {
          x = leftHanded ? svgWidth - paddingX - fi * fretSpacing + fretSpacing / 2 : paddingX + fi * fretSpacing - fretSpacing / 2;
        }
        // Flip string order for display (high E at top)
        const y = paddingY + (5 - n.string) * stringSpacing;
        const isRoot = n.note === root;
        const label = labelMode === 'notes'
          ? (names[n.note] ?? '')
          : (INTERVAL_LABELS[n.interval] ?? '');

        return (
          <G key={i}>
            <Circle cx={x} cy={y} r={9} fill={isRoot ? palette.gold : palette.surfaceRaised} stroke={isRoot ? palette.gold : palette.textSecondary} strokeWidth={1} />
            <SvgText x={x} y={y + 4} fill={isRoot ? palette.goldOnGold : palette.text} fontSize={8} textAnchor="middle" fontWeight={isRoot ? 'bold' : 'normal'}>
              {label}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

// ---- Mini Chord Diagram ----
function MiniChordDiagram({ chord, palette }: { chord: ChordVoicing; palette: Palette }) {
  const w = 55;
  const h = 65;
  const frets = chord.frets;
  const minFret = Math.min(...frets.filter((f) => f > 0));
  const startFret = chord.barreAt ? chord.barreAt : (minFret <= 3 ? 1 : minFret);
  const stringSpacing = w / 7;
  const fretSpacing = h / 6;

  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* Frets */}
      {Array.from({ length: 5 }).map((_, i) => (
        <Line key={i} x1={stringSpacing} y1={(i + 1) * fretSpacing} x2={6 * stringSpacing} y2={(i + 1) * fretSpacing} stroke={palette.hairline} strokeWidth={i === 0 && startFret <= 1 ? 2 : 0.5} />
      ))}
      {/* Strings */}
      {Array.from({ length: 6 }).map((_, i) => (
        <Line key={i} x1={(i + 1) * stringSpacing} y1={fretSpacing} x2={(i + 1) * stringSpacing} y2={5 * fretSpacing} stroke={palette.textSecondary + '60'} strokeWidth={0.5} />
      ))}
      {/* Dots */}
      {frets.map((f, i) => {
        const x = (i + 1) * stringSpacing;
        if (f === -1) {
          return <SvgText key={i} x={x} y={fretSpacing - 3} fill={palette.textSecondary} fontSize={7} textAnchor="middle">×</SvgText>;
        }
        if (f === 0) {
          return <Circle key={i} cx={x} cy={fretSpacing - 5} r={3} stroke={palette.textSecondary} strokeWidth={0.5} fill="none" />;
        }
        const fy = (f - startFret + 0.5) * fretSpacing + fretSpacing;
        return <Circle key={i} cx={x} cy={fy} r={3.5} fill={palette.gold} />;
      })}
    </Svg>
  );
}

// ---- Chord Detail ----
function ChordDetail({ chord, palette, leftHanded }: { chord: ChordVoicing; palette: Palette; leftHanded: boolean }) {
  const w = 220;
  const h = 180;
  const frets = chord.frets;
  const minFret = Math.min(...frets.filter((f) => f > 0));
  const startFret = chord.barreAt ? chord.barreAt : (minFret <= 3 ? 1 : minFret);
  const stringSpacing = w / 7;
  const fretSpacing = h / 7;

  const getX = (stringIdx: number) => {
    const x = (stringIdx + 1) * stringSpacing;
    return leftHanded ? w - x + stringSpacing : x;
  };

  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      {/* Nut / frets */}
      {Array.from({ length: 6 }).map((_, i) => (
        <Line key={i} x1={stringSpacing} y1={(i + 1) * fretSpacing} x2={6 * stringSpacing} y2={(i + 1) * fretSpacing}
          stroke={palette.hairline} strokeWidth={i === 0 && startFret <= 1 ? 3 : 1} />
      ))}
      {/* Strings */}
      {Array.from({ length: 6 }).map((_, i) => (
        <Line key={i} x1={getX(i)} y1={fretSpacing} x2={getX(i)} y2={6 * fretSpacing}
          stroke={palette.textSecondary + '80'} strokeWidth={1 + (5 - i) * 0.2} />
      ))}
      {/* Barre */}
      {chord.barreAt !== undefined && chord.barreStrings && (
        <Rect
          x={Math.min(getX(chord.barreStrings[0]), getX(chord.barreStrings[1])) - 4}
          y={(chord.barreAt - startFret + 0.25) * fretSpacing + fretSpacing}
          width={Math.abs(getX(chord.barreStrings[1]) - getX(chord.barreStrings[0])) + 8}
          height={fretSpacing * 0.5}
          rx={4}
          fill={palette.gold + '80'}
        />
      )}
      {/* Dots */}
      {frets.map((f, i) => {
        const x = getX(i);
        if (f === -1) {
          return <SvgText key={i} x={x} y={fretSpacing - 5} fill={palette.textSecondary} fontSize={12} textAnchor="middle">×</SvgText>;
        }
        if (f === 0) {
          return <Circle key={i} cx={x} cy={fretSpacing - 7} r={5} stroke={palette.textSecondary} strokeWidth={1} fill="none" />;
        }
        const fy = (f - startFret + 0.5) * fretSpacing + fretSpacing;
        const finger = chord.fingers?.[i] ?? 0;
        return (
          <G key={i}>
            <Circle cx={x} cy={fy} r={8} fill={palette.gold} />
            {finger > 0 && (
              <SvgText x={x} y={fy + 4} fill={palette.goldOnGold} fontSize={10} textAnchor="middle" fontWeight="bold">
                {finger}
              </SvgText>
            )}
          </G>
        );
      })}
      {/* Start fret label */}
      {startFret > 1 && (
        <SvgText x={leftHanded ? w - 8 : 8} y={fretSpacing + fretSpacing * 0.6} fill={palette.textSecondary} fontSize={10} textAnchor="middle">
          {startFret}
        </SvgText>
      )}
    </Svg>
  );
}

function makeStyles(p: Palette) {
  return StyleSheet.create({
    container: { flex: 1 },
    scroll: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.xl },
    title: { color: p.text, fontSize: 20, fontFamily: FontFamilies.bodySemiBold, marginTop: Spacing.xs, marginBottom: Spacing.xs },
    card: {
      backgroundColor: p.surface, borderRadius: Radii.lg, padding: Spacing.sm,
      borderWidth: 1, borderColor: p.hairline, marginBottom: Spacing.xs,
    },
    chip: {
      backgroundColor: p.surfaceRaised, borderRadius: Radii.full,
      paddingVertical: 6, paddingHorizontal: 12,
      borderWidth: 1, borderColor: p.hairline,
    },
    chipText: { fontSize: 13, fontFamily: FontFamilies.bodyMedium },
    chordCard: {
      backgroundColor: p.surface, borderRadius: Radii.md, padding: 6,
      borderWidth: 1, borderColor: p.hairline, alignItems: 'center', width: 75,
    },
  });
}
