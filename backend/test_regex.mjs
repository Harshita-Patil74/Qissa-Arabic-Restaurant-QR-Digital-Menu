const cleanText = (str) =>
  (str || '')
    .toLowerCase()
    .replace(/['"`]/g, '')
    .replace(/[.,\/#!$%\^&\*;:{}=\-_~()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const query = "I'll have the Chicken Mandi. Complete my meal.";
const cleanQuery = cleanText(query);
console.log('Clean query:', cleanQuery);

const dishMatch = cleanQuery.match(/(?:ill have|i want|i d like|get me|order)\s+(?:the\s+)?(.+?)(?:\s+complete|\s+and|,|$)/i);
console.log('Match:', dishMatch);
if (dishMatch) {
  const dishName = dishMatch[1].replace(/\b(please|thanks|thank you)\b/gi, '').trim();
  console.log('Extracted dishName:', dishName);
  console.log('Lowercase:', dishName.toLowerCase());
}