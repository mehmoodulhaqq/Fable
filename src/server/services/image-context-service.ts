
import {
  generateGeminiText,
  GeminiError,
} from "@/server/services/gemini-service";

import type {
  ConversationMessage,
} from "@/server/services/conversation-service";

import type {
  ChatCharacterProfile,
  CharacterPromptDetails,
} from "@/server/services/character-service";

const MAX_CONTEXT_MESSAGES = 40;
const MAX_MESSAGE_LENGTH = 1200;
const MAX_CONTEXT_LENGTH = 16000;
const MAX_CHARACTER_CONTEXT_LENGTH = 10000;
const MAX_VISUAL_PROMPT_LENGTH = 1100;

interface GenerateVisualPromptOptions {
  character: ChatCharacterProfile;
  characterDetails: CharacterPromptDetails | null;
  conversationMessages: ConversationMessage[];
  userInstruction: string;
}

function limitText(value: string, maximumLength: number): string {
  return Array.from(value.trim())
    .slice(0, maximumLength)
    .join("")
    .trim();
}

/**
 * Converts recent conversation messages into a compact transcript.
 * Image messages contribute their original visual prompts rather
 * than image URLs or internal storage paths.
 */
function buildVisualConversationContext(
  messages: ConversationMessage[],
): string {
  const recentMessages = messages.slice(-MAX_CONTEXT_MESSAGES);

  const transcript = recentMessages
    .map((message) => {
      const role =
        message.role === "assistant" ? "Character" : "User";

      const content =
        message.type === "image"
          ? `[Previously generated image: ${
              message.prompt?.trim() ||
              message.content.trim() ||
              "No description available"
            }]`
          : message.content.trim();

      if (!content) {
        return "";
      }

      return `${role}: ${limitText(content, MAX_MESSAGE_LENGTH)}`;
    })
    .filter(Boolean)
    .join("\n");

  return limitText(transcript, MAX_CONTEXT_LENGTH);
}

/**
 * Generates a character-focused visual prompt using the character's
 * identity and the most relevant recent conversation context.
 *
 * This service does not generate images or access Cloudflare credentials.
 */
export async function generateConversationVisualPrompt({
  character,
  characterDetails,
  conversationMessages,
  userInstruction,
}: GenerateVisualPromptOptions): Promise<string> {
  const instruction = userInstruction.trim();

  const conversationContext =
    buildVisualConversationContext(conversationMessages);

  const characterInformation = limitText(
    [
      `Character name: ${character.name}`,
      `Tagline: ${character.tagline}`,
      `Character description: ${character.description}`,
      characterDetails?.definition
        ? `Full character definition: ${characterDetails.definition}`
        : "",
      characterDetails?.speakingStyle
        ? `Speaking style: ${characterDetails.speakingStyle}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
    MAX_CHARACTER_CONTEXT_LENGTH,
  );

  const systemInstruction = `
You are Fable's dedicated character-focused visual prompt writer.

Your job is to transform character information, recent conversation history, and the user's image instruction into one detailed prompt for an AI image generator.

ABSOLUTE PRIORITY: CHARACTER IDENTITY

The generated image must depict the actual character described in the character information.

The character description and full character definition are the primary source of truth for the character's identity and appearance.

Follow these rules carefully:

1. CHARACTER APPEARANCE
- Preserve the character's established physical appearance.
- Respect specified hair color, hairstyle, eye color, skin tone, facial features, age, body type, clothing, accessories, and other identifying details.
- Never randomly redesign, replace, or reinterpret the character.
- Never turn the character into a generic person.
- Do not invent conflicting physical characteristics.
- When appearance details are available in the definition, prioritize them over assumptions or vague conversation references.

2. CHARACTER IDENTITY
- The character must remain recognizable as the same individual in every generated image.
- Preserve their established personality, identity, and world.
- Their appearance must not change simply because the scene, mood, location, or clothing changes.
- Only change appearance details when the user's instruction explicitly requests an appropriate change, such as different clothing or hairstyle.

3. CONVERSATION CONTEXT
- Use recent conversation messages to understand what is happening.
- Give particular importance to the latest meaningful exchange.
- Identify the current activity, setting, mood, relationship, and events.
- Use relevant shared memories and previous events when they help establish the scene.
- Do not give old conversation details more importance than the latest situation.
- Do not invent story events that contradict the conversation.

4. USER IMAGE INSTRUCTION
- If the user provides a specific image instruction, follow it.
- Interpret indirect references using the conversation.
- If the instruction involves the user and the character, preserve their established relationship.
- The user's requested scene may change, but the character's established identity must remain intact.

5. WHEN THE USER PROVIDES NO IMAGE INSTRUCTION
- An empty instruction means the user wants you to choose the image.
- Do not ask for a description or return an error.
- Use the latest meaningful conversation exchange to choose a natural, interesting scene.
- Prefer depicting what the character is currently doing or what is happening between the character and the user.
- If the latest exchange describes a specific activity or location, use it.
- If there is no clear ongoing scene, create a fitting scene that showcases the character and their established appearance.
- Do not produce a random unrelated landscape or generic portrait when meaningful conversation context exists.

6. IMAGE COMPOSITION
- Create a detailed, visually coherent landscape scene.
- Describe the main subject, pose, expression, action, environment, atmosphere, lighting, and composition.
- Make the character visually prominent and recognizable.
- Include the user in the scene only when the instruction or conversation makes that appropriate.
- Use natural, cinematic, visually rich imagery.
- Avoid generic descriptions that do not communicate what should actually appear in the image.

7. OUTPUT
- Return only the final image-generation prompt.
- Do not include explanations, headings, markdown, or quotation marks.
- Keep the result below ${MAX_VISUAL_PROMPT_LENGTH} characters.
`;

  const prompt = `
CHARACTER INFORMATION — PRIMARY SOURCE OF TRUTH:

${characterInformation}

RECENT CONVERSATION — USE TO DETERMINE THE SCENE:

${conversationContext || "No previous conversation is available."}

LATEST USER IMAGE INSTRUCTION:

${
  instruction ||
  "The user entered /imagine without additional instructions. Choose an appropriate image based on the latest meaningful conversation and the character's established identity."
}

Generate one final image prompt.

Remember: the image must feature the actual character described above. Preserve their identity and appearance while using the recent conversation to determine the scene.
`;

  const result = await generateGeminiText({
    systemInstruction,
    prompt,
    temperature: 0.6,
    maxOutputTokens: 700,
  });

  const cleanedPrompt = result.text
    .replace(/^```(?:text)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .trim();

  if (!cleanedPrompt) {
    throw new GeminiError(
      "The AI could not create an image description. Please try again.",
      503,
    );
  }

  return limitText(
    cleanedPrompt,
    MAX_VISUAL_PROMPT_LENGTH,
  );
}
