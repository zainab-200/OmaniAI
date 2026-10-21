// Code examples for the developer page. They use the placeholder YOUR_API_KEY —
// never a real key. The base URL comes from the server configuration.

export type ExampleLanguage = 'curl' | 'node' | 'php' | 'python';

export const exampleLabels: Record<ExampleLanguage, string> = {
    curl: 'cURL',
    node: 'Node.js',
    php: 'PHP',
    python: 'Python',
};

export function chatExamples(baseUrl: string): Record<ExampleLanguage, string> {
    const url = `${baseUrl}/ai/chat`;

    return {
        curl: `curl -X POST "${url}" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json" \\
  -d '{"message": "What is the capital of Oman?", "task": "chat"}'`,

        node: `// Node.js 18+ (server-side only). Set the key first:
//   OMANIAI_API_KEY=YOUR_API_KEY
const response = await fetch("${url}", {
  method: "POST",
  headers: {
    "Authorization": \`Bearer \${process.env.OMANIAI_API_KEY}\`,
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
  body: JSON.stringify({ message: "What is the capital of Oman?", task: "chat" }),
});

const body = await response.json();
if (!response.ok) {
  throw new Error(\`\${body.error.code}: \${body.error.message}\`);
}
console.log(body.data.reply);`,

        php: `<?php
// Server-side. Set the key first: OMANIAI_API_KEY=YOUR_API_KEY
$ch = curl_init("${url}");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        "Authorization: Bearer " . getenv("OMANIAI_API_KEY"),
        "Content-Type: application/json",
        "Accept: application/json",
    ],
    CURLOPT_POSTFIELDS => json_encode(["message" => "What is the capital of Oman?", "task" => "chat"]),
]);

$body = json_decode(curl_exec($ch), true);
$status = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
curl_close($ch);

echo $status === 200
    ? $body["data"]["reply"]
    : $body["error"]["code"] . ": " . $body["error"]["message"];`,

        python: `# Python 3 with "requests" (pip install requests). Set the key first:
#   OMANIAI_API_KEY=YOUR_API_KEY
import os
import requests

response = requests.post(
    "${url}",
    headers={
        "Authorization": f"Bearer {os.environ['OMANIAI_API_KEY']}",
        "Accept": "application/json",
    },
    json={"message": "What is the capital of Oman?", "task": "chat"},
    timeout=90,
)

body = response.json()
if response.ok:
    print(body["data"]["reply"])
else:
    print(body["error"]["code"], body["error"]["message"])`,
    };
}

export const chatResponseExample = `{
  "data": {
    "reply": "The capital of Oman is Muscat.",
    "truncated": false,
    "model": "kimi-k2.6"
  },
  "usage": {
    "prompt_tokens": 42,
    "completion_tokens": 9,
    "remaining_today": 99
  }
}`;

export function usageExample(baseUrl: string): string {
    return `curl "${baseUrl}/usage" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Accept: application/json"`;
}

export const usageResponseExample = `{
  "data": {
    "daily_limit": 100,
    "used_today": 1,
    "remaining_today": 99,
    "resets_at": "2026-10-22T00:00:00+00:00",
    "rate_limit_per_minute": 60
  }
}`;
