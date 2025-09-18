require('dotenv').config();
const { OpenAIClient, AzureKeyCredential } = require('@azure/openai');

console.log('Testing Azure OpenAI connection...');
console.log('Endpoint:', process.env.AZURE_OPENAI_ENDPOINT);
console.log('Deployment:', process.env.AZURE_OPENAI_DEPLOYMENT);
console.log('API Version:', process.env.AZURE_OPENAI_API_VERSION);

async function testConnection() {
  try {
    const client = new OpenAIClient(
      process.env.AZURE_OPENAI_ENDPOINT,
      new AzureKeyCredential(process.env.AZURE_OPENAI_API_KEY)
    );

    console.log('Client created successfully');

    const response = await client.getChatCompletions(
      process.env.AZURE_OPENAI_DEPLOYMENT,
      [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Say hello in 5 words.' }
      ],
      {
        maxTokens: 50
      }
    );

    console.log('Response received:', response.choices[0].message.content);
  } catch (error) {
    console.error('Error details:');
    console.error('Message:', error.message);
    console.error('Type:', error.type);
    console.error('Status Code:', error.statusCode);
    console.error('Full error:', error);
  }
}

testConnection();