# How large language models work

53 seconds • 1920 × 1080 • 30 fps • English

The question “Why is the sky blue?” connects all seven scenes. The graphics use a simplified token split, projected vectors, one illustrative attention head and simulated probabilities. They do not represent measured internals of ChatGPT. The example reply is an illustration of a generation loop.

## 01 · Question · 00:00.00–00:07.20
> Have you ever wondered what actually happens behind the scenes when you ask ChatGPT a question?

In a centered chat window, type the question from 0.60 to 3.10. Reveal tokens, layers and prediction below it at 3.25, 3.75 and 4.25. Push the camera in as the narrator asks the question.

## 02 · Tokenization · 00:07.20–00:14.52
> When you enter a prompt, the language model first breaks your text into smaller pieces called tokens.

Keep the question centered. At 10.70 split it into six colored pieces with staggered arcs. At 12.70 introduce the index beneath each box. This is one illustrative segmentation. Tokenizers can include whitespace and split a single word across multiple tokens.

## 03 · Embeddings · 00:14.52–00:23.70
> These tokens are then converted into numerical representations called embeddings, which help the model process information about words and their relationships.

Lift the same six boxes into the upper row. Starting around 15.87, draw a column of values beneath each. At 19.12 collapse the columns into points on an oblique grid. Connect sky and blue at 21.52. The displayed coordinates are examples.

## 04 · Transformer architecture · 00:23.70–00:30.58
> These embeddings pass through multiple transformer layers, where the model processes relationships between different tokens.

Move the tokens to the left edge. Build three columns starting at 24.50, 25.12 and 25.74. Pass particles through attention and feed-forward blocks, then into the next layer. The ellipsis represents the remaining stack. Normalization and residual paths are omitted for readability.

## 05 · Self-attention · 00:30.58–00:38.66
> The attention mechanism helps the model determine which parts of the input are most relevant when processing each token.

Unfold the tokens in reading order. From 31.18 draw arcs from the last position back toward prior positions. From 35.18 emphasize two connections and dim the other boxes. Line width illustrates relative attention, not a complete explanation of a model decision.

## 06 · Next-token prediction · 00:38.66–00:46.06
> The model calculates probabilities for possible next tokens and selects one based on its generation settings.

Place the prompt above a bar chart. At 39.94 grow the four bars to 56%, 24%, 14% and 6%. At 42.86 highlight “The” in green. “Other” combines unlisted possibilities. Different decoding settings can yield different selections.

## 07 · Response · 00:46.06–00:53.00
> This process repeats token by token until the model generates a complete response.

Return to the original chat. Carry “The” into the response. Reveal the remaining pieces through 51.56 as a moving point cycles along Predict → Append → Repeat. Hold the complete answer for reading, then fade the scene.

## Project files

- script.json holds the requested narration. words.json contains the local timing estimates.
- public/voice.wav is the generated English demo voice. No speaker footage or background music is used.
- Diagrams.tsx contains the SVG components. Plate.tsx holds the common layout and cue boundaries. Film.tsx synchronizes the voice and scenes. index.tsx registers the composition.
- Run `npm run explainer` from the project root on this Mac. For new audio, adjust scene boundaries, element cues and total frames together.
