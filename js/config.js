/* ==========================================================================
   SITE SETTINGS: the only file you need to edit to connect the live features.
   Nothing secret goes here. This file is public (it is part of the website).
   Secret keys live only on the chatbot server (see README.md).
   ========================================================================== */
window.SITE_CONFIG = {
  // 1) AI CHATBOT: paste your deployed chat server address here (see README, "Chatbot setup").
  //    Example: "https://ashman-chat.your-name.workers.dev/chat"
  CHAT_API_URL: "https://ashman-portfolio-chat.ashmanyousuf-offical.workers.dev/chat",

  // 2) CONTACT FORM: free access key from https://web3forms.com (enter your email there, they email you the key).
  //    The key is safe to be public: it can only send mail to YOUR address.
  //    While this is empty, the form falls back to opening the visitor's email app.
  WEB3FORMS_ACCESS_KEY: "",

  EMAIL: "ashmanyousuf.offical@gmail.com",
  BOT_NAME: "Ashman’s AI Assistant"
};
