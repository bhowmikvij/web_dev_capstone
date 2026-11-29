export function formatGenerationText(type, targetRole, content) {
  if (!content) return '';
  const heading = type === 'resume' ? 'Resume Content' : 'Interview Practice Questions';
  const lines = [`# ${heading} — ${targetRole}`, ''];

  if (typeof content === 'string') {
    lines.push(content);
    return lines.join('\n');
  }

  if (Array.isArray(content)) {
    content.forEach((item, index) => {
      const q = item?.question || String(item);
      lines.push(`${index + 1}. ${q}`);
      if (item?.whatToCover) {
        lines.push(`   What to cover: ${item.whatToCover}`);
      }
      lines.push('');
    });
    return lines.join('\n').trim();
  }

  if (content.summary) {
    lines.push('## Professional Summary', content.summary, '');
  }
  if (Array.isArray(content.bullets) && content.bullets.length > 0) {
    lines.push('## Resume Bullet Points');
    content.bullets.forEach(b => lines.push(`- ${b}`));
  }
  return lines.join('\n').trim();
}

export function downloadTextFile(filename, text) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
