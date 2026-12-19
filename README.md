# YTC (YouTube Chat Bot) — Version 1

YTC is a command-line chatbot that answers questions about YouTube transcripts. This is the first version, with regular updates and improvements planned.

## Setup

Use Python 3.12. From the repository root on Linux or macOS, run the following commands.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp -n .env.example .env
```

In `.env`, set `GOOGLE_API_KEY` from [Google AI Studio](https://aistudio.google.com/apikey) and `GROQ_API_KEY` from [Groq Console](https://console.groq.com/keys). You can also export both variables in your shell. Keep your keys private.

```sh
python CHAT_BOT.PY
```

## Chat with a video

1. Type `UPLOAD_VID` and press Enter.
2. Paste a link like `https://www.youtube.com/watch?v=VIDEO_ID` or `https://youtu.be/VIDEO_ID`. Choose a video with accessible English or Hindi captions.
3. Ask a question such as “What are the speaker’s three main points?”
4. Type `EXIT` to quit.

## How v1 handles your data

YTC fetches captions from YouTube and sends transcript chunks to Google for embedding with `gemini-embedding-001`. Chroma stores the chunks and vectors locally in `chroma_db3/`. All videos share one collection across sessions, so answers may draw on earlier uploads.

Groq’s `openai/gpt-oss-20b` classifies questions and generates replies using the current chat history. For video questions, YTC retrieves up to three relevant chunks and includes them in the request. Chat history resets on exit.

Invalid links, unavailable captions, network restrictions or API errors can end the session. Playlist management and video analytics are outside the scope of v1.
