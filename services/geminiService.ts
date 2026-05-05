import { GoogleGenAI, Type, Modality } from "@google/genai";
import { type ConversationLine, type Question, type SpeakerProfile } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const availableVoices: SpeakerProfile['voice'][] = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'];

const speakerNames = [
    "Alex", "Jordan", "Taylor", "Morgan", "Casey", "Riley", "Jamie", "Parker",
    "Rowan", "Skyler", "Quinn", "Cameron", "Avery", "Blake", "Drew", "Finley",
    "Hayden", "Kendall", "Sam", "Pat", "Chris", "Dana"
];

const getRandomTopic = (): string => {
    const topics = [
        "planning a weekend trip",
        "discussing a recent movie",
        "deciding where to go for dinner",
        "a student asking a professor for help",
        "two friends catching up over coffee",
        "booking a hotel room",
        "complaining about a faulty product",
        "making plans for a holiday",
        "discussing a challenging project at work",
        "a conversation at a library about a book"
    ];
    return topics[Math.floor(Math.random() * topics.length)];
};

export async function generateConversationScript(): Promise<{ script: ConversationLine[]; speakers: SpeakerProfile[] }> {
    const topic = getRandomTopic();
    
    // Pick two different random names
    const name1Index = Math.floor(Math.random() * speakerNames.length);
    let name2Index = Math.floor(Math.random() * (speakerNames.length - 1));
    if (name2Index >= name1Index) {
        name2Index += 1;
    }

    const speaker1Name = speakerNames[name1Index];
    const speaker2Name = speakerNames[name2Index];

    const speaker1Voice = availableVoices[Math.floor(Math.random() * availableVoices.length)];
    let speaker2Voice: SpeakerProfile['voice'];
    do {
        speaker2Voice = availableVoices[Math.floor(Math.random() * availableVoices.length)];
    } while (speaker1Voice === speaker2Voice);

    const speakers: SpeakerProfile[] = [
        { name: speaker1Name, voice: speaker1Voice },
        { name: speaker2Name, voice: speaker2Voice },
    ];
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Generate a short, natural-sounding conversation script between two speakers, ${speaker1Name} and ${speaker2Name}, about "${topic}". The conversation should have between 6 and 10 lines in total.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    script: {
                        type: Type.ARRAY,
                        description: "The conversation script.",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                speaker: {
                                    type: Type.STRING,
                                    description: `The name of the speaker, either "${speaker1Name}" or "${speaker2Name}".`,
                                },
                                line: {
                                    type: Type.STRING,
                                    description: "The line spoken by the speaker.",
                                }
                            },
                            required: ["speaker", "line"],
                        }
                    }
                },
                required: ["script"],
            }
        }
    });

    const jsonResponse = JSON.parse(response.text);
    return { script: jsonResponse.script, speakers };
}

export async function generateConversationAudio(script: ConversationLine[], speakers: SpeakerProfile[]): Promise<string> {
    const fullScriptForTts = script.map(line => `${line.speaker}: ${line.line}`).join('\n');
    const prompt = `TTS the following conversation:\n${fullScriptForTts}`;
    
    const speakerConfigs = speakers.map(s => ({
        speaker: s.name,
        voiceConfig: { prebuiltVoiceConfig: { voiceName: s.voice } }
    }));

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: speakerConfigs
                }
            }
        }
    });

    const audioPart = response.candidates?.[0]?.content?.parts?.[0];
    if (audioPart && audioPart.inlineData) {
        return audioPart.inlineData.data;
    }
    
    throw new Error("Failed to generate conversation audio.");
}

export async function generateQuestions(script: ConversationLine[]): Promise<Question[]> {
    const fullScript = script.map(line => `${line.speaker}: ${line.line}`).join('\n');
    const prompt = `Based on the following conversation, generate 2 multiple-choice questions to test comprehension. For each question, provide 4 options and indicate the correct answer index. The questions should test for main ideas, specific details, or inferences.

Conversation:
---
${fullScript}
---
`;
    
    const response = await ai.models.generateContent({
        model: "gemini-2.5-pro",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    questions: {
                        type: Type.ARRAY,
                        description: "An array of 2 comprehension questions.",
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                questionText: {
                                    type: Type.STRING,
                                    description: "The text of the question."
                                },
                                options: {
                                    type: Type.ARRAY,
                                    description: "An array of 4 possible answers.",
                                    items: { type: Type.STRING }
                                },
                                correctAnswerIndex: {
                                    type: Type.INTEGER,
                                    description: "The 0-based index of the correct answer in the options array."
                                }
                            },
                            required: ["questionText", "options", "correctAnswerIndex"]
                        }
                    }
                },
                required: ["questions"]
            }
        }
    });
    
    const jsonResponse = JSON.parse(response.text);
    return jsonResponse.questions;
}