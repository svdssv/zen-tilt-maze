
import { GoogleGenAI } from "@google/genai";

// 注意：在 GitHub Pages 上 process.env 不可用。
// 如果是简单的静态部署，API_KEY 通常需要通过其他方式注入，
// 但为了保持演示运行，这里假设环境已处理，或你可以临时硬编码用于测试（注意安全！）。
const ai = new GoogleGenAI({ apiKey: "YOUR_API_KEY_HERE" });

export async function getLevelEncouragement(level, status, lang) {
  try {
    const langContext = lang === 'zh' ? '用中文' : 'in English';
    const prompt = status === 'won' 
      ? `玩家通过了倾斜迷宫第 ${level} 关。给一句禅意鼓励，${langContext}。`
      : `玩家掉进陷阱。给一句关于平衡的禅意格言，${langContext}。`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text.trim();
  } catch (error) {
    return lang === 'zh' ? "心如止水。" : "Stay balanced.";
  }
}
