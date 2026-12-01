// Display info for each class. Keys must match the class names returned by the backend.
export const CLASS_INFO = {
  anthracnose: {
    title: 'Anthracnose',
    color: '#f87171',
    tone: 'danger',
    summary:
      'A fungal disease that causes dark brown to black spots and blight on flowers and panicles, often leading to flower drop. It spreads fastest in warm, humid or rainy weather.',
  },
  'powdery mildew': {
    title: 'Powdery Mildew',
    color: '#60a5fa',
    tone: 'danger',
    summary:
      'A fungal disease that shows as a white, powdery coating on flower panicles and young fruit. It can cause flowers and small fruits to dry up and fall.',
  },
  healthy: {
    title: 'Healthy',
    color: '#4ade80',
    tone: 'good',
    summary:
      'No visible signs of the diseases this model knows about. Keep monitoring the flowers regularly, especially during humid weather.',
  },
  'mango malformation': {
    title: 'Mango Malformation',
    color: '#fbbf24',
    tone: 'danger',
    summary:
      'A disorder where flower panicles become thick, crowded and distorted, with mostly sterile flowers. It greatly reduces fruit set.',
  },
}

export function infoFor(label) {
  return (
    CLASS_INFO[label] || {
      title: label.replace(/\b\w/g, (c) => c.toUpperCase()),
      color: '#a3a3a3',
      tone: 'neutral',
      summary: '',
    }
  )
}
