import { describe, expect, it } from 'vitest';
import {
  cardDescription,
  cardName,
  characterName,
  characterDescription,
  roleName,
  translateServerMessage,
} from '../i18n';

describe('Bang Vietnamese i18n', () => {
  it('translates roles and card names', () => {
    expect(roleName('Sheriff', 'vi')).toBe('Cảnh sát trưởng');
    expect(roleName('Renegade', 'vi')).toBe('Kẻ phản bội');
    expect(cardName('Bang!', 'vi')).toBe('Bang!');
    expect(cardName('General Store', 'vi')).toBe('Cửa hàng tổng hợp');
    expect(cardName('Missed!', 'vi')).toBe('Trượt!');
    expect(cardDescription('Bang!', 'vi')).toBe('Tấn công một người chơi trong tầm.');
    expect(cardDescription('Rev. Carabine', 'en')).toBe('Weapon range 4.');
  });

  it('keeps character display names consistent', () => {
    expect(characterName('Lucky Duke', 'vi')).toBe('Lucky Duke');
    expect(characterName('Rose Doolan', 'en')).toBe('Rose Doolan');
  });

  it('maps common server errors and dynamic range errors', () => {
    expect(translateServerMessage('The match is over.', 'vi')).toBe('Ván đấu đã kết thúc.');
    expect(translateServerMessage('Out of range: distance 3, range 1.', 'vi')).toBe(
      'Ngoài tầm bắn: khoảng cách 3, tầm súng 1.',
    );
    expect(translateServerMessage('Card conservation failed (count 83).', 'vi')).toBe(
      'Dữ liệu lá bài không bảo toàn. Ván chơi không thể tiếp tục.',
    );
  });

  it('does not mix English rule terms into Vietnamese character descriptions', () => {
    expect(characterDescription('Slab the Killer', 'vi')).toBe(
      'Cần hai lá Trượt! để né đòn Bang!.',
    );
    expect(characterDescription('Calamity Janet', 'vi')).toBe(
      'Có thể dùng lá Bang! thay Trượt! và lá Trượt! thay Bang!.',
    );
  });

  it('translates the Slab the Killer response requirement', () => {
    expect(translateServerMessage('You must respond with Missed!.', 'vi')).toBe(
      'Bạn phải phản ứng bằng Trượt!.',
    );
  });
});
