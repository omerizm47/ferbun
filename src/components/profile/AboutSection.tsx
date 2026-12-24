import React, { useMemo, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import * as Application from 'expo-application';
import appConfig from '../../../app.json';
import { FONT_SIZE, SPACING, ThemeColors } from '../../theme';
import { useColors } from '../../theme/ThemeProvider';
import { useLang } from '../../i18n/LanguageProvider';
import { CONTACT_EMAIL, CREDITS, PRIVACY_POLICY_URL, mailtoUrl } from '../../data/about';
import { KMR_RECORDINGS, SPEAKERS, SpeakerId } from '../../data/recordings';
import { useProgressStore } from '../../stores/progressStore';
import { useOnboardingStore } from '../../stores/onboardingStore';
import { showNotice } from '../../utils/confirm';
import { openPage } from '../../utils/openPage';
import TextLink from '../ui/TextLink';
import { Card, LinkRow, Section } from './controls';

/** The version of the installed app; the config stands in where there is none, as on the web. */
const APP_VERSION = Application.nativeApplicationVersion ?? appConfig.expo.version;

/** Counted by sound file: roj "sun" and roj "day" are one recording. */
const wordsReadBy = (speaker: SpeakerId): number =>
  new Set(Object.values(KMR_RECORDINGS).filter((r) => r.speaker === speaker).map((r) => r.clip)).size;

export default function AboutSection() {
  const c = useColors();
  const { t, lang } = useLang();
  const s = useMemo(() => makeStyles(c), [c]);
  const activeTrack = useProgressStore((st) => st.activeTrack);
  const replayIntro = useOnboardingStore((st) => st.replayIntro);
  const [showCredits, setShowCredits] = useState(false);

  // What is needed to find the mistake, and nothing about who found it.
  const details = t.about.mailDetails(APP_VERSION, t.track.names[activeTrack], lang === 'tr' ? t.language.turkishName : t.language.englishName);
  const mail = async (subject: string, prompt: string) => {
    try {
      await Linking.openURL(mailtoUrl(subject, `${prompt}\n\n\n\n${details}`));
    } catch {
      showNotice({ title: t.about.mailFailedTitle, message: t.about.mailFailedMessage(CONTACT_EMAIL), closeText: t.common.close });
    }
  };

  return (
    <Section title={t.about.title}>
      <Card>
        <LinkRow icon="flag-outline" title={t.about.report} sub={t.about.reportSub} onPress={() => mail(t.about.mailSubject, t.about.mailPrompt)} />
        <LinkRow icon="mail-outline" title={t.about.contact} sub={CONTACT_EMAIL} onPress={() => mail('Fêrbûn', '')} />
        <LinkRow icon="sparkles-outline" title={t.profile.replayIntro} sub={t.profile.replayIntroSub} onPress={replayIntro} />
        <LinkRow
          icon="shield-checkmark-outline"
          role="link"
          title={t.about.privacy}
          sub={t.about.privacySub}
          onPress={() => openPage(PRIVACY_POLICY_URL, t)}
        />
        <View>
          <LinkRow icon="library-outline" title={t.about.sources} sub={t.about.sourcesSub} expanded={showCredits} onPress={() => setShowCredits(!showCredits)} />
          {showCredits && (
            <View style={s.credits}>
              {CREDITS.map((credit) => (
                <View key={credit.title} accessible>
                  <Text style={s.creditTitle}>{credit.title}</Text>
                  {credit.author ? <Text style={s.creditText}>{credit.author}</Text> : null}
                  <Text style={s.creditText}>{credit.use[lang]}</Text>
                </View>
              ))}
              <View accessible>
                <Text style={s.creditTitle}>{t.about.speakers}</Text>
                <Text style={s.creditText}>{t.about.speakersNote}</Text>
              </View>
              {(Object.keys(SPEAKERS) as SpeakerId[]).map((id) => {
                const { name, licence, licenceUrl } = SPEAKERS[id];
                return (
                  <View key={id}>
                    <View accessible>
                      <Text style={s.creditTitle}>{name}</Text>
                      <Text style={s.creditText}>{t.about.speakerWords(wordsReadBy(id))}</Text>
                    </View>
                    <TextLink label={licence} accessibilityLabel={t.about.speakerLicenceA11y(name, licence)} onPress={() => openPage(licenceUrl, t)} />
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </Card>
      <Text style={s.version}>{t.about.version(APP_VERSION)}</Text>
    </Section>
  );
}

const makeStyles = (c: ThemeColors) => StyleSheet.create({
  credits: { gap: SPACING.md, paddingBottom: SPACING.md, paddingLeft: 24 + SPACING.md },
  creditTitle: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: c.midnight[800] },
  creditText: { fontSize: FONT_SIZE.xs, lineHeight: 17, color: c.gray[500] },
  version: { fontSize: FONT_SIZE.xs, color: c.gray[500], textAlign: 'center', marginTop: SPACING.md },
});
