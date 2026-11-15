import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Chip, OttLogo, Poster, Toggle, type OttService } from '@/components/atoms';
import { AccordionHeader, AgreementItem, OttTile, RatingInput, TextArea, TextField } from '@/components/molecules';
import { AdminSidebar, ChatComposer, CurationCard, Menu, Pagination, Stepper, TabList } from '@/components/organisms';

describe('ChatComposer', () => {
  it('sending 중에도 입력창은 활성 상태라 포커스를 잃지 않는다', async () => {
    const onSubmit = vi.fn();
    render(<ChatComposer value="영화" sending onSubmit={onSubmit} />);
    const input = screen.getByRole('textbox', { name: '메시지' });
    expect(input).toBeEnabled();
    expect(screen.getByRole('button', { name: '보내기' })).toBeDisabled();
    await userEvent.type(input, '{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('TabList', () => {
  const tabs = [
    { key: 'review', label: '리뷰' },
    { key: 'info', label: '정보' },
    { key: 'cast', label: '출연진' },
  ];

  it('tablist 안에 탭을 두고 선택된 탭만 Tab 키로 들어갈 수 있다', () => {
    render(<TabList label="작품 정보" tabs={tabs} value="info" />);
    const list = screen.getByRole('tablist', { name: '작품 정보' });
    const items = within(list).getAllByRole('tab');
    expect(items.map((item) => item.tabIndex)).toEqual([-1, 0, -1]);
  });

  it('화살표 키는 끝에서 처음으로 돌아가며 선택을 옮긴다', async () => {
    const onChange = vi.fn();
    render(<TabList label="작품 정보" tabs={tabs} value="cast" onChange={onChange} />);
    screen.getByRole('tab', { name: '출연진' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('review');
  });
});

describe('Menu', () => {
  const items = [
    { key: 'latest', label: '최신순' },
    { key: 'rating', label: '평점순' },
  ];

  it('menu 안의 항목이 선택 상태를 aria-checked로 알린다', () => {
    render(<Menu label="정렬" items={items} value="rating" />);
    const menu = screen.getByRole('menu', { name: '정렬' });
    expect(within(menu).getByRole('menuitemradio', { name: '평점순' })).toBeChecked();
    expect(within(menu).getByRole('menuitemradio', { name: '최신순' })).not.toBeChecked();
  });

  it('화살표 키로 항목 사이를 이동한다', async () => {
    render(<Menu label="정렬" items={items} value="latest" />);
    screen.getByRole('menuitemradio', { name: '최신순' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: '평점순' })).toHaveFocus();
  });
});

describe('RatingInput', () => {
  it('Tab 정지점은 하나이고 화살표 키로 값을 바꾼다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={3} onChange={onChange} />);
    expect(screen.getAllByRole('radio').map((star) => star.tabIndex)).toEqual([-1, -1, 0, -1, -1]);
    screen.getByRole('radio', { name: '3점' }).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it('미평가면 첫 번째 별이 Tab 정지점이다', () => {
    render(<RatingInput value={0} />);
    expect(screen.getByRole('radio', { name: '1점' }).tabIndex).toBe(0);
  });

  it('소수 값은 반올림해 체크 상태와 맞춘다', () => {
    render(<RatingInput value={3.5} />);
    expect(screen.getByRole('radio', { name: '4점' })).toBeChecked();
  });

  it('allowHalf면 화살표 키가 0.5씩 바꾼다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={3.5} allowHalf onChange={onChange} />);
    expect(screen.getByRole('radio', { name: '4점' }).tabIndex).toBe(0);
    screen.getByRole('radio', { name: '4점' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenLastCalledWith(3);
    // 부모가 값을 갱신하지 않아도 포커스한 별(3점)에서 0.5 올린다
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith(3.5);
  });

  it('allowHalf여도 미평가에서 왼쪽 화살표는 평점을 만들지 않고 오른쪽은 0.5점이다', async () => {
    const onChange = vi.fn();
    render(<RatingInput value={0} allowHalf onChange={onChange} />);
    screen.getByRole('radio', { name: '1점' }).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith(0.5);
  });
});

describe('Toggle과 소유 속성', () => {
  it('호출자의 onClick이 있어도 onChange가 불린다', async () => {
    const onChange = vi.fn();
    const onClick = vi.fn();
    render(<Toggle label="알림" onChange={onChange} onClick={onClick} />);
    await userEvent.click(screen.getByRole('switch', { name: '알림' }));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('호출자가 aria-checked를 덮어쓰지 못한다', () => {
    render(<Toggle label="알림" on aria-checked={false} />);
    expect(screen.getByRole('switch', { name: '알림' })).toBeChecked();
  });

  it('Chip의 aria-pressed는 state가 결정한다', () => {
    render(
      <Chip state="selected" aria-pressed={false}>
        액션
      </Chip>,
    );
    expect(screen.getByRole('button', { name: '액션' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('입력 필드', () => {
  it('TextArea 글자 수는 비제어 입력을 따라간다', async () => {
    render(<TextArea label="리뷰" defaultValue="abc" maxLength={100} showCounter />);
    expect(screen.getByText('3/100')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: '리뷰' }), 'xyz');
    expect(screen.getByText('6/100')).toBeInTheDocument();
  });

  it('TextArea의 호출자 onChange도 불린다', async () => {
    const onChange = vi.fn();
    render(<TextArea label="리뷰" maxLength={100} showCounter onChange={onChange} />);
    await userEvent.type(screen.getByRole('textbox', { name: '리뷰' }), 'a');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('error가 빈 문자열이면 오류로 취급하지 않는다', () => {
    render(<TextField label="이메일" helper="안내" error="" />);
    expect(screen.getByRole('textbox', { name: '이메일' })).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByText('안내')).toBeInTheDocument();
  });
});

describe('거짓 값과 접근 이름', () => {
  it('AdminSidebar는 환경을 모르면 dev라고 표시하지 않는다', () => {
    render(<AdminSidebar page="alerts" operator="운영자 A" />);
    expect(screen.getByText('환경 미확인')).toBeInTheDocument();
    expect(screen.queryByText('dev')).not.toBeInTheDocument();
  });

  it('Chip의 active는 selected와 같이 눌린 상태이고 disabled는 누를 수 없다', async () => {
    const onClick = vi.fn();
    render(
      <>
        <Chip state="active">액션</Chip>
        <Chip disabled onClick={onClick}>
          공포
        </Chip>
      </>,
    );
    expect(screen.getByRole('button', { name: '액션' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: '공포' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('Chip의 제외 상태를 접근 이름으로 구분한다', () => {
    render(<Chip state="excluded">공포</Chip>);
    expect(screen.getByRole('button', { name: '공포 제외됨' })).toBeInTheDocument();
  });

  it('Stepper 완료 단계는 내용이 있고 목록에 이름이 있다', () => {
    render(<Stepper current={3} />);
    const list = screen.getByRole('list', { name: '진행 단계' });
    expect(within(list).getByText('1단계 완료')).toBeInTheDocument();
    expect(within(list).getByText('2단계 완료')).toBeInTheDocument();
  });

  it('Stepper는 current가 steps보다 크면 전 단계를 완료로 본다', () => {
    const { container } = render(<Stepper current={4} />);
    expect(screen.getByText('3단계 완료')).toBeInTheDocument();
    expect(container.querySelector('[aria-current="step"]')).toBeNull();
  });

  it('OttTile과 Chip은 서비스 이름을 두 번 읽지 않는다', () => {
    render(
      <>
        <OttTile service="netflix" />
        <Chip ott="tving">티빙</Chip>
      </>,
    );
    expect(screen.getByRole('button', { name: '넷플릭스' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '티빙' })).toBeInTheDocument();
  });

  it('API가 모르는 OTT를 보내도 화면이 죽지 않는다', () => {
    render(<OttLogo service={'unknown-ott' as OttService} />);
    expect(screen.getByRole('img', { name: 'unknown-ott' })).toBeInTheDocument();
  });

  it('장식용 Poster는 이름 없는 이미지가 되지 않는다', () => {
    render(<Poster alt="" />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

describe('링크', () => {
  it('AgreementItem은 주소가 없으면 링크 글자를 보여주지 않는다', () => {
    render(<AgreementItem label="약관" linkLabel="보기" />);
    expect(screen.queryByText('보기')).not.toBeInTheDocument();
  });

  it('CurationCard는 주소가 없으면 링크 글자를 보여주지 않는다', () => {
    render(<CurationCard tags={[]} title="제목" comment="내용" byline="작성자" />);
    expect(screen.queryByText('자세히 보기')).not.toBeInTheDocument();
  });
});

describe('Pagination 경계값', () => {
  it('범위를 넘은 page는 마지막 페이지로 맞춘다', () => {
    render(<Pagination page={20} total={10} />);
    expect(screen.getByRole('button', { name: '10페이지' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: '다음 페이지' })).toBeDisabled();
  });

  it.each([0, 1])('total이 %i이면 표시하지 않는다', (total) => {
    render(<Pagination page={1} total={total} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('page가 NaN이면 첫 페이지로 본다', () => {
    render(<Pagination page={Number.NaN} total={3} />);
    expect(screen.getByRole('button', { name: '1페이지' })).toHaveAttribute('aria-current', 'page');
  });
});

describe('AccordionHeader', () => {
  it('접힘 상태를 알리고 onToggle을 호출한다', async () => {
    const onToggle = vi.fn();
    function Harness() {
      const [expanded, setExpanded] = useState(false);
      return (
        <AccordionHeader
          title="종류"
          expanded={expanded}
          onToggle={() => {
            onToggle();
            setExpanded(!expanded);
          }}
        />
      );
    }
    render(<Harness />);
    const header = screen.getByRole('button', { name: '종류' });
    expect(header).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(header);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(header).toHaveAttribute('aria-expanded', 'true');
  });
});
