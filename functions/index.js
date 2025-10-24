
const functions = require("firebase-functions");
const admin = require("firebase-admin");
const { GoogleGenerativeAI } = require("@google/generative-ai");

admin.initializeApp();

// Get Gemini API Key from environment configuration
const geminiApiKey = functions.config().gemini.key;
const genAI = new GoogleGenerativeAI(geminiApiKey);

exports.generateWithGemini = functions.https.onCall(async (data, context) => {
  // Check if the user is authenticated
  if (!context.auth) {
    throw new functions.https.HttpsError(
      "unauthenticated",
      "The function must be called while authenticated."
    );
  }

  const { model, contents, config } = data;

  if (!model || !contents || !config) {
    throw new functions.https.HttpsError(
      "invalid-argument",
      "The function must be called with 'model', 'contents', and 'config' arguments."
    );
  }

  try {
    const generativeModel = genAI.getGenerativeModel({ model });
    const result = await generativeModel.generateContent({ contents, ...config });
    
    // The response from the Gemini API might not be directly serializable,
    // so we extract the text part which is what we need.
    const responseText = result.response.text();
    
    return { text: responseText };

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new functions.https.HttpsError(
      "internal",
      "An error occurred while calling the Gemini API.",
      error.message
    );
  }
});
