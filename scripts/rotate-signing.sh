#!/usr/bin/env bash
# Signatur-Rotation (APK-Signaturschema v3, „Lineage“): neue APK wird mit einem NEUEN Schlüssel signiert und trägt einen
# Herkunftsnachweis zum ALTEN Schlüssel. Android (ab 9) erlaubt damit das Update über die installierte App – Daten bleiben.
#   rotate-signing.sh selftest <apk>   Probelauf mit Wegwerf-Schlüsseln (prüft nur, dass die Befehle und der Ablauf stimmen)
#   rotate-signing.sh real <apk>       echte Rotation: alter Schlüssel = signing/sunshine.p12 (+ ANDROID_KEYSTORE_PASS/_ALIAS),
#                                      neuer Schlüssel = Secrets ANDROID_KEYSTORE2_B64 / _PASS / ANDROID_KEY2_ALIAS (fehlen sie: nichts ändern)
# Bricht bei JEDEM Fehler ab (set -e): lieber kein Build als eine APK mit falscher Signatur, die sich nicht installieren lässt.
# KS2_FP (optional): erwarteter SHA-256-Fingerabdruck des neuen Zertifikats – passt er nicht, bricht der Build ab.
# ROT_MIN_SDK: ab welcher Android-Version der neue Schlüssel gilt (28 = Android 9; ohne Angabe nähme apksigner erst 33 = Android 13).
set -euo pipefail
ROT_MIN_SDK="${ROT_MIN_SDK:-28}"
MODE="${1:-}"; APK="${2:-}"
[ -f "$APK" ] || { echo "::error::APK nicht gefunden: $APK"; exit 1; }
APKSIGNER=$(ls "$ANDROID_HOME"/build-tools/*/apksigner 2>/dev/null | sort -V | tail -1 || true)
[ -n "$APKSIGNER" ] || { echo "::error::apksigner nicht gefunden"; exit 1; }
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT

fp() {   # SHA-256-Fingerabdruck des Zertifikats, klein, ohne Doppelpunkte:  fp <keystore> <passwort> <alias>
  keytool -list -v -keystore "$1" -storetype PKCS12 -storepass "$2" -alias "$3" 2>/dev/null | grep -m1 'SHA256:' | sed 's/.*SHA256: *//' | tr -d ':' | tr 'A-F' 'a-f'
}

rotate() {   # rotate <alt.p12> <altPass> <altAlias> <neu.p12> <neuPass> <neuAlias> <apk-ein> <apk-aus>
  export OLDPASS="$2" NEWPASS="$5"
  local OFP NFP; OFP=$(fp "$1" "$2" "$3"); NFP=$(fp "$4" "$5" "$6")
  [ -n "$OFP" ] && [ -n "$NFP" ] || { echo "::error::Fingerabdruck nicht lesbar (Passwort/Alias falsch?)"; exit 1; }
  [ "$OFP" != "$NFP" ] || { echo "::error::Alter und neuer Schlüssel sind identisch – keine Rotation nötig/möglich."; exit 1; }
  "$APKSIGNER" rotate --out "$W/lineage.bin" \
    --old-signer --ks "$1" --ks-type PKCS12 --ks-key-alias "$3" --ks-pass env:OLDPASS \
    --new-signer --ks "$4" --ks-type PKCS12 --ks-key-alias "$6" --ks-pass env:NEWPASS
  # Weg A (Standard von Google): v1/v2 mit dem ALTEN Schlüssel (läuft auf jedem Android), v3 mit Herkunftsnachweis + NEUEM Schlüssel (Android 9+ nimmt den neuen).
  # Der echte apksigner verlangt für v1 den ältesten Signierer – deshalb reicht „nur neuer Schlüssel + v1“ nicht (Fehler im ersten Probelauf).
  if ! "$APKSIGNER" sign --ks "$1" --ks-type PKCS12 --ks-key-alias "$3" --ks-pass env:OLDPASS \
      --next-signer --ks "$4" --ks-type PKCS12 --ks-key-alias "$6" --ks-pass env:NEWPASS --lineage "$W/lineage.bin" --rotation-min-sdk-version "$ROT_MIN_SDK" \
      --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out "$8" "$7"; then
    echo "::warning::Weg A (alter + neuer Signierer) ging nicht – Ersatzweg B: nur neuer Schlüssel, ohne v1 (Android 7+)"
    rm -f "$8"
    "$APKSIGNER" sign --ks "$4" --ks-type PKCS12 --ks-key-alias "$6" --ks-pass env:NEWPASS --lineage "$W/lineage.bin" --rotation-min-sdk-version "$ROT_MIN_SDK" \
      --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --out "$8" "$7"
  fi
  local L V; L=$("$APKSIGNER" lineage --in "$W/lineage.bin" --print-certs); V=$("$APKSIGNER" verify -v --print-certs "$8")
  echo "$L" | head -8; echo "$V" | head -8
  echo "$V" | grep -q 'Verified using v3 scheme (APK Signature Scheme v3): true' || { echo "::error::APK ist nicht v3-signiert"; exit 1; }
  { echo "$V" | grep -qi "$NFP" || "$APKSIGNER" lineage --in "$8" --print-certs 2>/dev/null | grep -qi "$NFP"; } || { echo "::error::Die APK trägt nicht den neuen Schlüssel"; exit 1; }
  echo "$L" | grep -qi "$OFP" && echo "$L" | grep -qi "$NFP" || { echo "::error::Der Herkunftsnachweis enthält nicht beide Schlüssel"; exit 1; }
  # Was sieht ein Gerät ab ROT_MIN_SDK (z. B. Android 9) wirklich? Muss der NEUE Schlüssel sein, der alte darf dort nicht mehr als Signierer auftauchen.
  local N; N=$("$APKSIGNER" verify --print-certs --min-sdk-version "$ROT_MIN_SDK" "$8" | grep -i 'certificate SHA-256' || true); echo "Ab SDK $ROT_MIN_SDK: $N"
  echo "$N" | grep -qi "$NFP" || { echo "::error::Ab SDK $ROT_MIN_SDK gilt der neue Schlüssel nicht"; exit 1; }
  if echo "$N" | grep -qi "$OFP"; then echo "::error::Ab SDK $ROT_MIN_SDK gilt noch der alte Schlüssel"; exit 1; fi
  local po pn; po=$(echo "$L" | grep -i -n "$OFP" | head -1 | cut -d: -f1); pn=$(echo "$L" | grep -i -n "$NFP" | head -1 | cut -d: -f1)
  [ "$po" -lt "$pn" ] || { echo "::error::Reihenfolge im Herkunftsnachweis falsch (alt muss vor neu stehen)"; exit 1; }
  echo "Rotation ok: alt ${OFP:0:16}… → neu ${NFP:0:16}…"
}

case "$MODE" in
  selftest)
    for n in alt neu; do
      keytool -genkeypair -keystore "$W/$n.p12" -storetype PKCS12 -alias "k$n" -keyalg RSA -keysize 2048 -validity 30 -dname "CN=Selbsttest $n" -storepass selbsttest -keypass selbsttest >/dev/null 2>&1
    done
    cp "$APK" "$W/in.apk"
    # „installierter“ Zustand: mit dem alten Schlüssel signiert, dann rotieren
    "$APKSIGNER" sign --ks "$W/alt.p12" --ks-type PKCS12 --ks-key-alias kalt --ks-pass pass:selbsttest --out "$W/alt.apk" "$W/in.apk"
    rotate "$W/alt.p12" selbsttest kalt "$W/neu.p12" selbsttest kneu "$W/alt.apk" "$W/neu.apk"
    echo "Selbsttest der Signatur-Rotation bestanden."
    ;;
  real)
    # Ist ein Fingerabdruck vorgegeben, ist die Rotation Pflicht: eine APK nur mit dem alten Schlüssel ließe sich über die rotierte App nicht mehr installieren.
    if [ -z "${KS2_B64:-}" ] && [ -n "${KS2_FP:-}" ]; then echo "::error::Secret ANDROID_KEYSTORE2_B64 fehlt – ohne den neuen Schlüssel ließe sich die APK nicht über die installierte App aktualisieren."; exit 1; fi
    if [ -z "${KS2_B64:-}" ]; then echo "Kein neuer Schlüssel hinterlegt (ANDROID_KEYSTORE2_B64) – die Signatur bleibt wie bisher."; exit 0; fi
    [ -n "${KS2_PASS:-}" ] && [ -n "${KS2_ALIAS:-}" ] || { echo "::error::ANDROID_KEYSTORE2_PASS oder ANDROID_KEY2_ALIAS fehlt"; exit 1; }
    [ -f signing/sunshine.p12 ] || { echo "::error::signing/sunshine.p12 (alter Schlüssel) fehlt"; exit 1; }
    # Beim Kopieren am Handy rutschen leicht Leerzeichen/Zeilenumbrüche mit hinein: im Base64-Wert überall entfernen, bei Passwort und Alias nur am Rand.
    trim() { printf '%s' "$1" | tr -d '\r\n' | sed 's/^[[:space:]]*//; s/[[:space:]]*$//'; }
    KS2_PASS=$(trim "$KS2_PASS"); KS2_ALIAS=$(trim "$KS2_ALIAS"); B=$(printf '%s' "$KS2_B64" | tr -d '[:space:]')
    if ! printf '%s' "$B" | base64 -d > "$W/neu.p12" 2>/dev/null; then
      echo "::error::ANDROID_KEYSTORE2_B64 ist kein gültiger Base64-Text (${#B} Zeichen, davon $(printf '%s' "$B" | tr -d 'A-Za-z0-9+/=' | wc -m) unzulässig) – bitte den Wert neu kopieren und das Secret überschreiben."; exit 1
    fi
    if [ -n "${KS2_FP:-}" ]; then
      WANT=$(echo "$KS2_FP" | tr -d ': ' | tr 'A-F' 'a-f'); HAVE=$(fp "$W/neu.p12" "$KS2_PASS" "$KS2_ALIAS" || true)
      [ -n "$HAVE" ] || { echo "::error::Neuer Schlüssel nicht lesbar – Datei, Passwort oder Alias in den Secrets stimmt nicht"; exit 1; }
      [ "$HAVE" = "$WANT" ] || { echo "::error::Neuer Schlüssel hat einen anderen Fingerabdruck als erwartet (${HAVE:0:16}… statt ${WANT:0:16}…)"; exit 1; }
      echo "Fingerabdruck des neuen Schlüssels stimmt: ${HAVE:0:16}…"
    fi
    rotate signing/sunshine.p12 "${KS_PASS:-sunshine-daw-signing}" "${KS_ALIAS:-sunshine}" "$W/neu.p12" "$KS2_PASS" "$KS2_ALIAS" "$APK" "$W/out.apk"
    cp "$W/out.apk" "$APK"
    echo "APK ist jetzt mit dem neuen Schlüssel signiert und trägt den Herkunftsnachweis."
    ;;
  *) echo "Aufruf: rotate-signing.sh selftest|real <apk>"; exit 2 ;;
esac
