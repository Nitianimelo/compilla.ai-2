const SIGNALS: Array<{ code: string; name: string; words: RegExp; chars?: RegExp }> = [
  {
    code: "pt",
    name: "Brazilian Portuguese",
    words: /\b(que|não|nao|para|com|você|voce|está|esta|quero|preciso|como|isso|fazer|criar|coisa|também|tambem|porque|então|entao|aqui|agora|depois|antes|sobre|mas|muito|tudo|nada|sim|olá|ola|obrigado|obrigada|desculpa|favor|adicionar|mudar|trocar|deixa|vou|posso|tenho|tem|seu|sua|meu|minha|onde|quando|funciona|botão|botao|tela|página|pagina|usuário|usuario)\b/gi,
    chars: /[ãõâêôáéíóúàçÃÕÂÊÔÁÉÍÓÚÀÇ]/g,
  },
  {
    code: "es",
    name: "Spanish",
    words: /\b(que|para|con|usted|tú|tu|está|quiero|necesito|cómo|como|esto|hacer|crear|cosa|también|porque|entonces|aquí|aqui|ahora|después|despues|antes|sobre|pero|muy|todo|nada|sí|si|hola|gracias|por favor|añadir|añadir|cambiar|botón|boton|pantalla|página|pagina|usuario|donde|cuando|funciona)\b/gi,
    chars: /[áéíóúñ¿¡ÁÉÍÓÚÑ]/g,
  },
  {
    code: "en",
    name: "English",
    words: /\b(the|and|is|you|that|for|with|this|are|want|need|how|make|create|thing|also|because|then|here|now|later|before|about|but|very|all|nothing|yes|hello|thanks|please|add|change|button|screen|page|user|where|when|works|should|would|could|will|can|i|me|my|it|to|of|in|on|at)\b/gi,
  },
  {
    code: "fr",
    name: "French",
    words: /\b(le|la|les|que|pour|avec|vous|tu|est|veux|veux|besoin|comment|faire|créer|chose|aussi|parce que|alors|ici|maintenant|après|avant|sur|mais|très|tres|tout|rien|oui|bonjour|merci|s'il vous plaît|ajouter|changer|bouton|écran|ecran|page|utilisateur|où|ou|quand|fonctionne)\b/gi,
    chars: /[àâçéèêëîïôûùüÿœÀÂÇÉÈÊËÎÏÔÛÙÜŸŒ]/g,
  },
  {
    code: "de",
    name: "German",
    words: /\b(der|die|das|und|ist|du|Sie|für|mit|will|brauche|wie|machen|erstellen|Ding|auch|weil|dann|hier|jetzt|später|spater|vorher|über|uber|aber|sehr|alles|nichts|ja|hallo|danke|bitte|hinzufügen|ändern|andern|Knopf|Bildschirm|Seite|Benutzer|wo|wann|funktioniert)\b/gi,
    chars: /[äöüßÄÖÜ]/g,
  },
]

export function detectLanguage(text: string): string {
  if (!text || text.length < 2) return "Brazilian Portuguese"
  const sample = text.slice(0, 800)
  let best = { name: "Brazilian Portuguese", score: 0 }
  for (const lang of SIGNALS) {
    const wordHits = (sample.match(lang.words) ?? []).length
    const charHits = lang.chars ? (sample.match(lang.chars) ?? []).length : 0
    const score = wordHits * 2 + charHits * 3
    if (score > best.score) best = { name: lang.name, score }
  }
  return best.score === 0 ? "Brazilian Portuguese" : best.name
}
