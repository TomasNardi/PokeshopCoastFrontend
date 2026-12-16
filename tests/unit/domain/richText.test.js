import { describe, expect, it } from 'vitest';
import { toParagraphs } from '@/domain/richText';

describe('toParagraphs', () => {
  it('HTML del editor → párrafos sin etiquetas', () => {
    expect(toParagraphs('<p>prueba</p>')).toEqual(['prueba']);
    expect(toParagraphs('<p>Uno <strong>dos</strong></p><p>A&nbsp;&amp;&nbsp;B<br>C</p>')).toEqual(['Uno dos', 'A & B\nC']);
    expect(toParagraphs('<ul><li>a</li><li>b</li></ul>')).toEqual(['• a\n• b']);
  });
  it('vacío del editor → nada (se usa el texto por defecto)', () => {
    expect(toParagraphs('<p></p>')).toEqual([]);
    expect(toParagraphs('<p>&nbsp;</p>')).toEqual([]);
    expect(toParagraphs(null)).toEqual([]);
  });
  it('texto plano igual, con < sueltos', () => {
    expect(toParagraphs('100 sleeves\r\nstandard\n\nprecio < 5 y > 2')).toEqual(['100 sleeves\nstandard', 'precio < 5 y > 2']);
  });
  it('nunca deja scripts', () => {
    expect(toParagraphs('<p>hola</p><script>alert(1)</script>')).toEqual(['hola']);
  });
});
