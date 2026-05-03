export const logErrorToSlack = async ({ method, path, message, stack, statusCode }) => {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url) return;
  const payload = {
    text: `:rotating_light: *Error ${statusCode}* en BildyApp`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*${statusCode}* \`${method} ${path}\`\n*Time:* ${new Date().toISOString()}\n*Message:* ${message}`
        }
      },
      {
        type: 'section',
        text: { type: 'mrkdwn', text: '```' + (stack || '').slice(0, 1500) + '```' }
      }
    ]
  };
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
  }
};
