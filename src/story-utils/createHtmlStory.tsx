import type { StoryFn } from "@storybook/react";

/**
 * Oppretter en historie som viser rå HTML-innhold.
 * Nyttig for å vise hvordan komponenter rendres som ren HTML.
 */
export function createHtmlStory(htmlContent: string, options?: Record<string, unknown>): StoryFn {
  const story: StoryFn = () => {
    return <div dangerouslySetInnerHTML={{ __html: htmlContent }} />;
  };
  
  story.parameters = {
    htmlSource: htmlContent, // The tab selector reads the original HTML here.
    docs: {
      source: {
        code: htmlContent,
        language: 'html',
        type: 'code'
      }
    },
    ...options
  };
  
  return story;
}