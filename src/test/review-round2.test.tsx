import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { VisuallyHidden, type OttService } from '@/components/atoms';
import { MenuItem, OttTile, RatingInput, TextArea, TextField } from '@/components/molecules';
import { AdminSidebar, Menu, TabList } from '@/components/organisms';

const tabs = [
  { key: 'a', label: 'A' },
  { key: 'b', label: 'B' },
  { key: 'c', label: 'C' },
  { key: 'd', label: 'D' },
];

describe('TabList 2차', () => {
  it('value가 어떤 탭과도 맞지 않아도 첫 탭으로 들어갈 수 있다', () => {
    render(<TabList label="탭" tabs={tabs} value="zzz" />);
    expect(screen.getAllByRole('tab').map((tab) => tab.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it('부모가 value를 갱신하지 않아도 포커스 기준으로 계속 이동한다', async () => {
    const onChange = vi.fn();
    render(<TabList label="탭" tabs={tabs} value="a" onChange={onChange} />);
    screen.getByRole('tab', { name: 'A' }).focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(onChange.mock.calls.map(([key]) => key)).toEqual(['b', 'c']);
    expect(screen.getByRole('tab', { name: 'C' })).toHaveFocus();
  });

  it('idPrefix를 주면 탭과 패널을 연결한다', () => {
    render(<TabList label="탭" tabs={tabs} value="a" idPrefix="work" />);
    const tab = screen.getByRole('tab', { name: 'A' });
    expect(tab).toHaveAttribute('id', 'work-tab-a');
    expect(tab).toHaveAttribute('aria-controls', 'work-panel-a');
  });
});

describe('RatingInput 2차', () => {
  it('부모가 value를 갱신하지 않아도 포커스 기준으로 이동한다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={3} onChange={onChange} />);
    screen.getByRole('radio', { name: '3점' }).focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([4, 5]);
    expect(screen.getByRole('radio', { name: '5점' })).toHaveFocus();
  });

  it('끝에서 더 누르면 onChange를 부르지 않는다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={1} onChange={onChange} />);
    screen.getByRole('radio', { name: '1점' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('미평가에서 왼쪽 화살표는 평점을 만들지 않는다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={0} onChange={onChange} />);
    screen.getByRole('radio', { name: '1점' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('미평가에서 오른쪽 화살표는 1점이다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={0} onChange={onChange} />);
    screen.getByRole('radio', { name: '1점' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith(1);
  });
});

describe('Menu 2차', () => {
  const items = [
    { key: 'one', label: '하나' },
    { key: 'two', label: '둘' },
    { key: 'three', label: '셋' },
  ];

  it('Escape와 Tab은 onClose를 부른다', async () => {
    const onClose = vi.fn();
    render(<Menu label="메뉴" items={items} onClose={onClose} />);
    screen.getByRole('menuitem', { name: '하나' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await userEvent.tab();
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('Home과 End로 양 끝에 간다', async () => {
    render(<Menu label="메뉴" items={items} />);
    screen.getByRole('menuitem', { name: '둘' }).focus();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: '셋' })).toHaveFocus();
    await userEvent.keyboard('{Home}');
    expect(screen.getByRole('menuitem', { name: '하나' })).toHaveFocus();
  });

  it('value가 없는 동작 메뉴는 라디오로 알리지 않는다', () => {
    render(<MenuItem>이름 변경</MenuItem>);
    expect(screen.getByRole('menuitem', { name: '이름 변경' })).not.toHaveAttribute('aria-checked');
  });
});

describe('기타 2차', () => {
  it('목록에 없는 OTT도 OttTile 이름이 있다', () => {
    render(<OttTile service={'appletv' as OttService} />);
    expect(screen.getByRole('button', { name: 'appletv' })).toBeInTheDocument();
  });

  it('form reset 후 TextArea 글자 수가 초기값으로 돌아간다', async () => {
    render(
      <form data-testid="form">
        <TextArea label="리뷰" maxLength={10} showCounter />
      </form>,
    );
    await userEvent.type(screen.getByRole('textbox', { name: '리뷰' }), 'abc');
    expect(screen.getByText('3/10')).toBeInTheDocument();
    (screen.getByTestId('form') as HTMLFormElement).reset();
    expect(await screen.findByText('0/10')).toBeInTheDocument();
  });

  it('빈 문자열 환경값은 미확인으로 표시한다', () => {
    render(<AdminSidebar page="alerts" operator="운영자" environment="" />);
    expect(screen.getByText('환경 미확인')).toBeInTheDocument();
  });

  it('호출자의 aria-describedby가 오류 연결을 끊지 않는다', () => {
    render(
      <>
        <span id="extra">추가 설명</span>
        <TextField label="이메일" error="형식 오류" aria-describedby="extra" />
      </>,
    );
    expect(screen.getByRole('textbox', { name: '이메일' })).toHaveAccessibleDescription('형식 오류 추가 설명');
  });

  it('VisuallyHidden은 className을 줘도 숨김이 유지된다', () => {
    render(<VisuallyHidden className="custom">숨김</VisuallyHidden>);
    expect(screen.getByText('숨김')).toHaveClass('custom', 'hidden');
  });
});
