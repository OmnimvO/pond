import PDFDocument from 'pdfkit';
import type {
  Flashcard,
  QuizQuestion,
  Lesson,
  StudyReviewer,
} from '../utils/contentTypes.js';

export type MaterialType = 'flashcards' | 'quiz' | 'lesson' | 'reviewer';

interface FlashcardContent {
  title: string;
  flashcards: Flashcard[];
}

interface QuizContent {
  title: string;
  questions: QuizQuestion[];
}

interface LessonContent extends Lesson {}

interface ReviewerContent extends StudyReviewer {}

function createDocument() {
  return new PDFDocument({
    size: 'A4',
    margins: {
      top: 50,
      bottom: 50,
      left: 50,
      right: 50,
    },
    bufferPages: true,
  });
}


function addFooter(doc: ReturnType<typeof createDocument>) {
  const range = doc.bufferedPageRange();

  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);

    const footerText = `P.O.N.D. | Page ${i + 1} of ${range.count}`;

    doc.save();

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#888888');

    const footerWidth = doc.widthOfString(footerText);
    const footerX = (doc.page.width - footerWidth) / 2;

    doc.text(footerText, footerX, doc.page.height - 40, {
      lineBreak: false,
    });

    doc.restore();
  }
}

function addTitle(
  doc: ReturnType<typeof createDocument>,
  title: string,
  topic: string
) {
  doc
    .font('Helvetica-Bold')
    .fontSize(22)
    .fillColor('#237C91')
    .text(title, { align: 'center' });

  doc.moveDown(0.5);

  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor('#666666')
    .text(`Topic: ${topic}`, { align: 'center' });

  doc.moveDown(2);
}

function generateFlashcardPDF(
  content: FlashcardContent,
  topic: string
) {
  const doc = createDocument();
  const pageWidth = doc.page.width;
  const margin = 50;
  const gap = 15;
  const cardWidth = (pageWidth - margin * 2 - gap) / 2;
  const cardHeight = 210;

  addTitle(doc, content.title, topic);

  let column = 0;
  let y = doc.y;

  for (let i = 0; i < content.flashcards.length; i++) {
    if (y + cardHeight > doc.page.height - 65) {
      doc.addPage();
      column = 0;
      y = 50;
    }

    const x = margin + column * (cardWidth + gap);

    doc
      .roundedRect(x, y, cardWidth, cardHeight, 8)
      .lineWidth(1)
      .strokeColor('#A8CDD4')
      .stroke();

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#237C91')
      .text(`FLASHCARD ${i + 1}`, x + 12, y + 12, {
        width: cardWidth - 24,
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(12)
      .fillColor('#222222')
      .text('QUESTION', x + 12, y + 38, {
        width: cardWidth - 24,
      });

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#333333')
      .text(content.flashcards[i].question, x + 12, y + 55, {
        width: cardWidth - 24,
        height: 55,
        ellipsis: true,
      });

    doc
      .moveTo(x + 12, y + 120)
      .lineTo(x + cardWidth - 12, y + 120)
      .dash(3, { space: 3 })
      .strokeColor('#A8CDD4')
      .stroke()
      .undash();

    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#237C91')
      .text('ANSWER', x + 12, y + 132, {
        width: cardWidth - 24,
      });

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#333333')
      .text(content.flashcards[i].answer, x + 12, y + 149, {
        width: cardWidth - 24,
        height: 48,
        ellipsis: true,
      });

    if (column === 0) {
      column = 1;
    } else {
      column = 0;
      y += cardHeight + gap;
    }
  }

    console.log('Before footer:', doc.bufferedPageRange());
  addFooter(doc);
  console.log('After footer:', doc.bufferedPageRange());
  return doc;
}

function generateQuizPDF(content: QuizContent, topic: string) {
  const doc = createDocument();

  addTitle(doc, content.title, topic);

  doc
    .font('Helvetica-Bold')
    .fontSize(12)
    .fillColor('#222222')
    .text('Name: ______________________________________________');

  doc.moveDown(0.5);

  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#555555')
    .text('Instructions: Read each question carefully and write your answers.');

  doc.moveDown(1.5);

  content.questions.forEach((question, index) => {
    const questionText = `${index + 1}. ${question.question}`;
    doc.font('Helvetica-Bold').fontSize(11);

    const questionHeight = doc.heightOfString(questionText, {
      width: 495,
    });

    if (doc.y + questionHeight + 100 > doc.page.height - 65) {
      doc.addPage();
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#222222')
      .text(questionText);

    doc.moveDown(0.5);

    if (question.choices?.length) {
      question.choices.forEach((choice) => {
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#333333')
          .text(choice, { indent: 15 });

        doc.moveDown(0.2);
      });
    } else {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#333333')
        .text('Answer: __________________________________________', {
          indent: 15,
        });
    }

    doc.moveDown(1);
  });

  doc.addPage();

  doc
    .font('Helvetica-Bold')
    .fontSize(20)
    .fillColor('#237C91')
    .text('Answer Key and Explanations', { align: 'center' });

  doc.moveDown(1.5);

  content.questions.forEach((question, index) => {
    const answerText = `${index + 1}. ${question.answer}`;
    doc.font('Helvetica').fontSize(10);

    const explanationHeight = doc.heightOfString(question.explanation, {
      width: 495,
    });

    if (doc.y + explanationHeight + 65 > doc.page.height - 65) {
      doc.addPage();
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#237C91')
      .text(answerText);

    doc.moveDown(0.3);

    doc
      .font('Helvetica')
      .fontSize(10)
      .fillColor('#333333')
      .text(question.explanation);

    doc.moveDown(1);
  });

  addFooter(doc);
  return doc;
}

function generateLessonPDF(content: LessonContent, topic: string) {
  const doc = createDocument();

  addTitle(doc, content.title, topic);

  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor('#333333')
    .text(content.introduction, {
      align: 'justify',
      lineGap: 4,
    });

  doc.moveDown(1.5);

  content.sections.forEach((section) => {
    if (doc.y > doc.page.height - 150) {
      doc.addPage();
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor('#237C91')
      .text(section.heading);

    doc.moveDown(0.5);

    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#333333')
      .text(section.content, {
        align: 'justify',
        lineGap: 4,
      });

    doc.moveDown(0.5);

    if (section.examples?.length) {
      doc
        .font('Helvetica-Bold')
        .fontSize(10)
        .fillColor('#237C91')
        .text('Examples');

      section.examples.forEach((example) => {
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#333333')
          .text(`• ${example}`, {
            indent: 12,
            lineGap: 3,
          });

        doc.moveDown(0.3);
      });
    }

    doc.moveDown(1);
  });

  if (doc.y > doc.page.height - 180) {
    doc.addPage();
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(15)
    .fillColor('#237C91')
    .text('Key Takeaways');

  doc.moveDown(0.5);

  content.keyTakeaways.forEach((takeaway) => {
    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#333333')
      .text(`• ${takeaway}`, {
        indent: 12,
        lineGap: 4,
      });

    doc.moveDown(0.4);
  });

  addFooter(doc);
  return doc;
}

function generateReviewerPDF(
  content: ReviewerContent,
  topic: string
) {
  const doc = createDocument();

  addTitle(doc, content.title, topic);

  doc
    .font('Helvetica-Bold')
    .fontSize(15)
    .fillColor('#237C91')
    .text('Overview');

  doc.moveDown(0.5);

  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor('#333333')
    .text(content.overview, {
      align: 'justify',
      lineGap: 4,
    });

  doc.moveDown(1.5);

  content.sections.forEach((section, index) => {
    if (doc.y > doc.page.height - 150) {
      doc.addPage();
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor('#237C91')
      .text(`${index + 1}. ${section.heading}`);

    doc.moveDown(0.5);

    doc
      .font('Helvetica')
      .fontSize(11)
      .fillColor('#333333')
      .text(section.summary, {
        align: 'justify',
        lineGap: 4,
      });

    doc.moveDown(0.7);

    if (section.importantPoints.length) {
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#237C91')
        .text('Important Points');

      doc.moveDown(0.3);

      section.importantPoints.forEach((point) => {
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#333333')
          .text(`• ${point}`, {
            indent: 12,
            lineGap: 3,
          });

        doc.moveDown(0.3);
      });
    }

    if (section.keyTerms.length) {
      doc.moveDown(0.5);

      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#237C91')
        .text('Key Terms');

      doc.moveDown(0.3);

      section.keyTerms.forEach((item) => {
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#222222')
          .text(item.term);

        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#333333')
          .text(item.definition, {
            indent: 12,
            lineGap: 3,
          });

        doc.moveDown(0.4);
      });
    }

    doc.moveDown(1);
  });

  if (content.quickReview.length) {
    if (doc.y > doc.page.height - 150) {
      doc.addPage();
    }

    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor('#237C91')
      .text('Quick Review');

    doc.moveDown(0.5);

    content.quickReview.forEach((item) => {
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#333333')
        .text(`• ${item}`, {
          indent: 12,
          lineGap: 3,
        });

      doc.moveDown(0.3);
    });
  }

  if (content.selfCheckQuestions.length) {
    doc.addPage();

    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#237C91')
      .text('Self-Check Questions and Answers', {
        align: 'center',
      });

    doc.moveDown(1.5);

    content.selfCheckQuestions.forEach((item, index) => {
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#222222')
        .text(`${index + 1}. ${item.question}`);

      doc.moveDown(0.3);

      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#333333')
        .text(`Answer: ${item.answer}`, {
          indent: 12,
          lineGap: 3,
        });

      doc.moveDown(1);
    });
  }

  addFooter(doc);
  return doc;
}

export function generateMaterialPDF(
  type: MaterialType,
  topic: string,
  content:
    | FlashcardContent
    | QuizContent
    | LessonContent
    | ReviewerContent
) {
  if (type === 'flashcards') {
    return generateFlashcardPDF(content as FlashcardContent, topic);
  }

  if (type === 'quiz') {
    return generateQuizPDF(content as QuizContent, topic);
  }

  if (type === 'reviewer') {
    return generateReviewerPDF(content as ReviewerContent, topic);
  }

  return generateLessonPDF(content as LessonContent, topic);
}
