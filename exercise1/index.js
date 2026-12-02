
import ollama from "ollama";
import readline from "readline/promises";
import { stdin as input, stdout as output } from "process";

const MODEL = "llama3.2:1b";

const rl = readline.createInterface({
  input,
  output
});

// Temperature settings
const temperatures = {
  creative: 0.9,
  factual: 0.2
};

// 1. Generate Blog Outline with Streaming
const generateOutline = async (topic, temperature) => {
  console.log("\nGenerating Blog Outline...\n");

  const stream = await ollama.chat({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `You are a professional content assistant.

        Create a detailed blog post outline with:
        - An attractive title
        - Introduction
        - Main headings
        - Subheadings
        - Conclusion`
      },
      {
        role: "user",
        content: `Create a blog post outline about: ${topic}`
      }
    ],
    stream: true,
    options: {
      temperature,
      num_predict: 800
    }
  });

  let fullOutline = "";

  for await (const chunk of stream) {
    const content = chunk.message?.content || "";

    if (content) {
      process.stdout.write(content);
      fullOutline += content;
    }
  }

  console.log("\n\n--- Outline Complete ---");

  return fullOutline;
};

// 2. Summarize Outline in 2 Sentences
const summarizeOutline = async (outline, temperature) => {
  console.log("\nGenerating Summary...\n");

  const response = await ollama.chat({
    model: MODEL,
    messages: [
      {
        role: "system",
        content: `Summarize the given blog outline
        in exactly 2 sentences.
        Do not write more than 2 sentences.`
      },
      {
        role: "user",
        content: outline
      }
    ],
    options: {
      temperature,
      num_predict: 150
    }
  });

  return response.message.content;
};

// 3. Answer Follow-up Questions with Streaming
const answerQuestion = async (messages, question, temperature) => {

  messages.push({
    role: "user",
    content: question
  });

  const stream = await ollama.chat({
    model: MODEL,
    messages,
    stream: true,
    options: {
      temperature,
      num_predict: 400
    }
  });

  let answer = "";

  for await (const chunk of stream) {
    const content = chunk.message?.content || "";

    if (content) {
      process.stdout.write(content);
      answer += content;
    }
  }

  messages.push({
    role: "assistant",
    content: answer
  });

  console.log("\n");

  return answer;
};

// 4. Main Application
const main = async () => {
  try {

    console.log("==================================");
    console.log("     SMART CONTENT ASSISTANT");
    console.log("==================================");

    console.log(`\nAI Model: ${MODEL}`);

    // Get topic from user
    const topic = await rl.question(
      "\nEnter your blog topic: "
    );

    if (!topic.trim()) {
      console.log("Please enter a valid topic.");
      return;
    }

    // Choose content style
    console.log("\nChoose Content Style:");
    console.log("1. Creative");
    console.log("2. Factual");

    const choice = await rl.question("\nYour choice: ");

    if (choice !== "1" && choice !== "2") {
      console.log("Invalid choice. Please choose 1 or 2.");
      return;
    }

    const style = choice === "1" ? "creative" : "factual";

    const temperature = temperatures[style];

    console.log(`\nSelected Style: ${style}`);
    console.log(`Temperature: ${temperature}`);

    // Generate outline
    const outline = await generateOutline(
      topic,
      temperature
    );

    if (!outline.trim()) {
      console.log("Could not generate the outline.");
      return;
    }

    // Summarize outline
    const summary = await summarizeOutline(
      outline,
      temperature
    );

    console.log("\n========== SUMMARY ==========");
    console.log(summary);
    console.log("=============================");

    // Conversation history
    const messages = [
      {
        role: "system",
        content: `You are a helpful content assistant.

        Answer follow-up questions about this topic:
        ${topic}

        Use this blog outline as context:
        ${outline}

        Also use the summary:
        ${summary}`
      },
      {
        role: "assistant",
        content: `Here is the blog outline:\n${outline}\n\nSummary:\n${summary}`
      }
    ];

    // Follow-up questions
    console.log("\nYou can now ask follow-up questions.");
    console.log("Type 'exit' to quit.");

    while (true) {

      const question = await rl.question(
        "\nAsk a question: "
      );

      if (question.toLowerCase().trim() === "exit") {
        console.log(
          "\nThank you for using Smart Content Assistant!"
        );
        break;
      }

      if (!question.trim()) {
        console.log("Please enter a question.");
        continue;
      }

      console.log("\nAI Answer:\n");

      await answerQuestion(
        messages,
        question,
        temperature
      );
    }

  } catch (error) {

    console.error("\nError:", error.message);

    if (
      error.message.includes("ECONNREFUSED") ||
      error.message.includes("fetch failed")
    ) {
      console.log(
        "\nMake sure Ollama"
      );
    }

  } finally {
    rl.close();
  }
};

// Start application
main();

