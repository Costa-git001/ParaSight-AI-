# User manual

## Students and trainees

**Analyse an image**
1. Open *Analyse image*. Drop an image, browse for one, use **Phone camera** (on a phone held to the eyepiece or a
   phone microscope adapter) or **Webcam / microscope camera**.
2. Optional: drag on the preview to select a region of interest. *Use full image* clears it.
3. Click **Analyse image**. If the network fails you will see a message; your image stays selected - click
   **Retry analysis**.
4. On the result page: coloured boxes show detections (dashed = below threshold). Click a box or table row to select it.
   Yellow banner = low confidence, manual review required. Image-quality tips appear if the photo is blurred, dark or has glare.
5. The **AI-mapped 3D model** shows the reference morphology of the selected class. Compare it with your image.
6. Download the **PDF report** to attach to your lab notes.

**3D explorer** - pick a parasite and life stage, drag to rotate, scroll/pinch to zoom, click a structure or a
feature in the right panel to highlight it, adjust wall transparency and internal structures.

**Virtual lab** - (1) choose an unknown sample (quiz) or a parasite, choose a preparation and complete the procedure;
(2) scan the slide by dragging, start at 10x, centre an object, switch to 40x/100x, focus with coarse and fine focus,
set illumination; capture unlocks when the object is centred and sharp; (3) the capture is analysed by the AI;
(4) make your own identification, see the score and explore the 3D model.

## Reviewers / supervisors
Open *History & review*, filter **Pending review**, open a record, check the image against the boxes and the 3D
reference, then **Accept** or **Reject** (optionally with the corrected class and a comment). Every review is kept
with a timestamp. If the server sets `PARASIGHT_REVIEWER_TOKEN`, enter the token in the review form. *Delete*
permanently removes a record and its image (use for retention policy or mistaken uploads).

## Good practice
- Never put patient names or IDs in images, file names, names or comments.
- A negative AI result does not rule out infection; a positive one is not a diagnosis.
- If the red **DEMO DETECTOR** banner is visible, results are not from the trained model.
