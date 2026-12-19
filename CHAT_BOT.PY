from langchain_groq import ChatGroq
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage
from langchain_core.prompts import PromptTemplate
from langchain_core.runnables import RunnableBranch, RunnableParallel, RunnableLambda, RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser
from youtube_transcript_api import YouTubeTranscriptApi
from urllib.parse import urlparse, parse_qs
from langchain_text_splitters import CharacterTextSplitter
from langchain_chroma import Chroma
from dotenv import load_dotenv

load_dotenv()

embeddings = GoogleGenerativeAIEmbeddings(
    model="models/gemini-embedding-001"
)
model=ChatGroq(model="openai/gpt-oss-20b")
history=[SystemMessage(content="You are a helpful YouTube chatbot that answers questions based on uploaded video transcripts. If the user wants to upload a video, ask them to type UPLOAD_VID. You cannot manage playlists or access video analytics.")]
prompt=PromptTemplate(template="Please answer the following question from the given context and query: context : {context} and query: {query}", input_variables=['context','query'])
classifier=PromptTemplate(template="Classify the following query based on whether it requires knowledge from the uploaded YouTube video. Return only Requires_RAG_knowledge or Doesnt_Require_RAG_knowledge. Query: {query}", input_variables=['query'])
classifier_chain=classifier | model | StrOutputParser()
vs=Chroma(embedding_function=embeddings, persist_directory='chroma_db3', collection_name='sample_gemini3')
retriever=vs.as_retriever(search_kwargs={"k":3})
print("AI: I am YTC, the ultimate youtube chat_bot tell me how can i help you?")
history.append(AIMessage(content="I am YTC, the ultimate youtube chat_bot tell me how can i help you?"))
while(1):
    user_input=input("User :")
    if(user_input=='UPLOAD_VID'):
        print("AI: Please upload your video link")
        url=input("URL:")
        parsed_url=urlparse(url)
        if(parsed_url.netloc=='youtu.be'):
            video_id=parsed_url.path.lstrip('/')
        else:
            video_id=parse_qs(parsed_url.query)['v'][0]
        transcript=YouTubeTranscriptApi().fetch(video_id, languages=['en','hi'])
        text=" ".join(item.text for item in transcript)
        splitter=CharacterTextSplitter(chunk_size=1000, chunk_overlap=200, separator="")
        results=splitter.split_text(text)
        vs.add_texts(results)
        print("AI: Your video link has been uploaded")
    elif(user_input=='EXIT'):
        break
    else:
        #Execute a chain with conditional branch
        sentiment=classifier_chain.invoke({'query':user_input}).strip()
        condition=RunnableBranch(
            (lambda x: sentiment=='Requires_RAG_knowledge', RunnableParallel({'query':RunnablePassthrough(), 'context':retriever | RunnableLambda(lambda docs: "\n\n".join(doc.page_content for doc in docs))}) | prompt | RunnableLambda(lambda x: x.to_string())),
            RunnablePassthrough()
        )
        res=condition.invoke(user_input)
        fin=model.invoke(history+[HumanMessage(content=res)])
        print("AI:",fin.content)
        history.append(HumanMessage(content=user_input))
        history.append(AIMessage(content=fin.content))
