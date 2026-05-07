/**
 * Global markdown parser for sitewide usage.
 * Implements a lightweight custom parser to avoid ELOOP dependency blocks.
 */
export const parseMarkdown = (md: string): string => {
  let html = md
    .replace(/^### (.*$)/gim, '<h3 class="text-xl font-bold text-white mb-2">$1</h3>')
    .replace(/^## (.*$)/gim, '<h2 class="text-2xl font-black text-white mb-4">$1</h2>')
    .replace(/^# (.*$)/gim, '<h1 class="text-3xl font-black text-white mb-4">$1</h1>')
    .replace(/\*\*(.*?)\*\*/gim, '<strong class="font-bold text-cyan-400">$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em class="italic text-cyan-200">$1</em>')
    .replace(/\n\n/gim, '<br/><br/>')
  return `<p>${html}</p>`
};

/**
 * Parses a markdown document containing slides separated by <!-- slide -->
 */
export const parseSlides = (md: string) => {
  const rawSlides = md.split('<!-- slide -->').map(s => s.trim());
  
  return rawSlides.map(slide => {
    // Extract title from the first ## heading
    const titleMatch = slide.match(/^## (.*$)/m);
    const title = titleMatch ? titleMatch[1] : 'Slide';
    
    // Remove the heading from the content before parsing
    const contentMarkdown = slide.replace(/^## (.*$)/m, '').trim();
    
    return {
      title,
      content: parseMarkdown(contentMarkdown)
    };
  });
};
