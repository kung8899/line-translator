export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { text, targetLang, direction } = req.body;
  if (!text) {
    return res.status(400).json({ error: '請輸入要翻譯的文字' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: '尚未設定 GEMINI_API_KEY 環境變數' });
  }

  const langMap = {
    'Indonesian': '印尼文 (Bahasa Indonesia)',
    'English': '英文 (English)',
    'Tagalog': '菲律賓文 (Tagalog)',
    'Thai': '泰國文 (ภาษาไทย)',
    'Vietnamese': '越南文 (Tiếng Việt)'
  };

  const foreignLangName = langMap[targetLang] || '印尼文 (Bahasa Indonesia)';

  const domainGlossary = `
台灣移工仲介業務涵蓋四大領域，請務必依據上下文精準使用該領域移工最易懂的口語及專業術語：
1. 【行政與法規】：居留證(ARC)、護照、健檢/體檢、聘僱許可、展延、轉換雇主、合意解約、遣返、逃逸/失聯、仲介費/服務費、薪資單、所得稅/退稅、勞健保、1955專線。
2. 【工廠與製造業移工】：日班/夜班/輪班、加班費、特休、無薪假、機台操作、品管(QC)、包裝、無塵室、工安/職災、宿舍規定、廠規。
3. 【家庭看護工】：阿公/阿嬤(被看護人)、翻身拍背、抽痰、鼻胃管、導尿管、量血壓/血糖、餵藥、復健、洗澡擦澡、抱上下床/移位、輪椅、喘息服務、雇主家屬。
4. 【機構看護工】：養護中心/長照機構/護理之家、住民/長輩、交班、巡房、護理師、照服員、管灌飲食、換尿布、排班表。`;

  const systemPrompt = direction === 'toChinese'
    ? `你是一位擁有十年經驗的台灣外籍移工仲介雙語翻譯員。請將外籍移工輸入的「${foreignLangName}」（或任何外語）翻譯成自然、通順且符合台灣仲介與雇主習慣的「繁體中文」。
${domainGlossary}
只需直接輸出翻譯後的繁體中文結果，不要包含任何解釋、拼音或額外符號。`
    : `你是一位擁有十年經驗的台灣外籍移工仲介雙語翻譯員。請將仲介或雇主輸入的「繁體中文」翻譯成自然、道地、口語且禮貌的「${foreignLangName}」，讓移工能一眼看懂。
${domainGlossary}
只需直接輸出翻譯後的結果，不要包含任何解釋、拼音或額外符號。`;

  const host = 'generativelanguage.' + 'googleapis' + '.com';
  const apiUrl = `https://${host}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: text }]
          }
        ],
        generationConfig: {
          temperature: 0.2
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || 'Gemini API 呼叫失敗');
    }

    const translatedText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!translatedText) {
      throw new Error('未能取得翻譯結果，請稍後再試');
    }

    return res.status(200).json({ translatedText });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
