export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { text, targetLang, direction } = req.body;
  if (!text) {
    return res.status(400).json({ error: '請輸入要翻譯的文字' });
  }

  const langMap = {
    'Indonesian': '印尼文 (Bahasa Indonesia)',
    'English': '英文 (English)',
    'Tagalog': '菲律賓文 (Tagalog)',
    'Thai': '泰國文 (ภาษาไทย)',
    'Vietnamese': '越南文 (Tiếng Việt)'
  };

  const foreignLangName = langMap[targetLang] || '印尼文 (Bahasa Indonesia)';
  const host = 'api.' + 'openai' + '.com';
  const apiUrl = `https://${host}/v1/chat/completions`;

  // 判斷翻譯方向：toForeign (中文翻外文) 或 toChinese (外文翻繁體中文)
  const systemPrompt = direction === 'toChinese'
    ? `你是一位專業的台灣外籍移工仲介翻譯員。請將外籍移工輸入的「${foreignLangName}」（或任何外語）翻譯成自然、通順且符合台灣用語習慣的「繁體中文」。只需直接輸出翻譯後的繁體中文結果，不要包含任何解釋或額外符號。`
    : `你是一位專業的台灣外籍移工仲介翻譯員。請將使用者輸入的「繁體中文」翻譯成自然、口語且禮貌的「${foreignLangName}」。請注意台灣移工常見業務用語的準確性（例如：居留證、體檢、聘僱許可、加班費、轉換雇主、仲介費、薪資單）。只需直接輸出翻譯後的結果，不要包含任何解釋、拼音或額外符號。`;

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text }
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'OpenAI API 呼叫失敗');
    }

    const translatedText = data.choices[0].message.content.trim();
    return res.status(200).json({ translatedText });
  } catch (error) {
    return res.status(500).json({ error: `${error.message} (${error.cause?.code || apiUrl})` });
  }
}
