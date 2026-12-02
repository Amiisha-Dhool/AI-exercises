
import ollama from "ollama";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";
import { spawnSync } from "child_process";

const MODEL = "llama3.2:1b";

const rl = readline.createInterface({ input, output });

async function textToSpeech() {
  try {
    const text = await rl.question("Qor qoraalka aad rabto in cod loo badalo: ");

    if (!text.trim()) {
      console.log("Fadlan qoraal geli.");
      return;
    }

    console.log("\nOllama ayaa qoraalka diyaarinaya...");

    const response = await ollama.chat({
      model: MODEL,
      messages: [
        {
          role: "user",
          content: `Prepare this text for natural speech. Keep its original meaning and wording. Return only the spoken text:\n${text}`
        }
      ]
    });

    const speechText = response.message.content.trim();

    // PowerShell local Text-to-Speech
    const psScript = `
Add-Type -AssemblyName System.Speech

$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer
$speaker.Rate = 0
$speaker.Volume = 100

$speaker.SetOutputToWaveFile("$PWD\\speech.wav")
$speaker.Speak(${JSON.stringify(speechText)})
$speaker.Dispose()

Write-Output "Audio created successfully!"
`;

    const encoded = Buffer
      .from(psScript, "utf16le")
      .toString("base64");

    const result = spawnSync(
      "powershell.exe",
      ["-NoProfile", "-EncodedCommand", encoded],
      { encoding: "utf8" }
    );

    if (result.error || result.status !== 0) {
      throw new Error(result.stderr || result.error?.message);
    }

    console.log("\nWaa lagu guuleystay!");
    console.log("Audio file: speech.wav");

  } catch (error) {
    console.log("Error:", error.message);
  } finally {
    rl.close();
  }
}

textToSpeech();
