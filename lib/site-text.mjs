// Keep the source content intact. Remove pictographs, flags and keycap sequences for display.
const emoji=/(?:[#*0-9]\uFE0F?\u20E3|[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}])(?:[\uFE0E\uFE0F\u200D\u{E0020}-\u{E007F}])*/gu
export function siteText(value){
  return String(value??'').replace(emoji,' ').replace(/ {2,}/g,' ').replace(/ +([.,!?])/g,'$1').trim()
}
