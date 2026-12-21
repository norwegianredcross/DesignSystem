import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, within, userEvent, waitFor, fn } from 'storybook/test';
import { Donor, type DonorProps } from './index';

const meta: Meta<typeof Donor> = {
  title: 'Components/Donor',
  component: Donor,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    // Vipps brand colors give about 2.9:1 contrast. Only the Vipps button is exempt.
    // See TESTING.md for the contrast policy.
    a11y: {
      config: {
        rules: [
          {
            id: 'color-contrast',
            selector: '*:not([data-brand-exception="vipps"]):not([data-brand-exception="vipps"] *)',
          },
        ],
      },
    },
  },
  argTypes: {
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'neutral', 'secondary-color-rust', 'additional-color-ocean'],
      description: 'Theme scope for the whole component (real data-color scopes).',
    },
    amounts: {
      control: 'object',
      description: 'Preset donation amounts',
    },
    defaultAmount: {
      control: 'number',
      description: 'Default selected amount',
    },
    oneTimeLabel: {
      control: 'text',
      description: 'Label for one-time tab',
    },
    monthlyLabel: {
      control: 'text',
      description: 'Label for monthly tab',
    },
    customAmountPlaceholder: {
      control: 'text',
      description: 'Placeholder for custom amount input',
    },
    amountLabel: {
      control: 'text',
      description: 'Label above amount buttons',
    },
    impactMessage: {
      control: 'text',
      description: 'Impact message template (use {amount} as placeholder)',
    },
    vippsButtonLabel: {
      control: 'text',
      description: 'Text before Vipps logo on payment button',
    },
    avtalegiroLabel: {
      control: 'text',
      description: 'Avtalegiro link text',
    },
    avtalegiroHref: {
      control: 'text',
      description: 'Avtalegiro link URL',
    },
    currencySuffix: {
      control: 'text',
      description: 'Currency suffix (e.g. "kr")',
    },
    showVippsButton: {
      control: 'boolean',
      description: 'Show/hide Vipps button',
    },
    showAvtalegiroLink: {
      control: 'boolean',
      description: 'Show/hide avtalegiro link',
    },
    showImpactMessage: {
      control: 'boolean',
      description: 'Show/hide impact message',
    },
    heartVariant: {
      control: 'select',
      options: ['filled', 'outlined'],
      description: 'Heart icon variant for the impact message',
    },
    onVippsClick: {
      action: 'vippsClick',
      description: 'Callback when Vipps button is clicked',
    },
    onAvtalegiroClick: {
      action: 'avtalegiroClick',
      description: 'Callback when avtalegiro link is clicked',
    },
    onAmountChange: {
      action: 'amountChange',
      description: 'Callback when amount changes',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Donor>;

export const Default: Story = {
  args: {
    impactMessage: 'En gave på {amount} bidrar til at Røde Kors kan hjelpe mennesker i nød',
  },
};

export const OneTime: Story = {
  args: {
    defaultFrequency: 'one-time',
    oneTimeLabel: 'En gang',
    monthlyLabel: 'Hver måned',
    impactMessage: 'En gave på {amount} bidrar til at Røde Kors kan hjelpe mennesker i nød',
  },
};

export const Monthly: Story = {
  args: {
    defaultAmount: 660,
    impactMessage: 'En gave på {amount} gir mat til en familie i en uke',
  },
};

export const CustomAmounts: Story = {
  args: {
    amounts: [
      { value: 100, label: '100 kr' },
      { value: 250, label: '250 kr' },
      { value: 500, label: '500 kr' },
    ],
    defaultAmount: 250,
    impactMessage: 'Med {amount} kan vi hjelpe enda flere',
  },
};

export const WithoutVipps: Story = {
  args: {
    showVippsButton: false,
    showAvtalegiroLink: true,
  },
};


// The bold amount splits the impact message across text nodes.
const IMPACT_MESSAGE = 'En gave på {amount} bidrar til at Røde Kors kan hjelpe mennesker i nød';

export const TestPresetSelection: Story = {
  name: 'Test: Preset Amount Selection',
  args: {
    impactMessage: IMPACT_MESSAGE,
    onAmountChange: fn(),
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const impact = canvas.getByText(/bidrar til at Røde Kors/);

    expect(impact).toHaveTextContent('En gave på 345 kr bidrar til at Røde Kors kan hjelpe mennesker i nød');

    await userEvent.click(canvas.getByRole('button', { name: '220 kr' }));
    expect(args.onAmountChange).toHaveBeenLastCalledWith(220, 'monthly');
    await waitFor(() => {
      expect(impact).toHaveTextContent('En gave på 220 kr bidrar til');
    });

    await userEvent.click(canvas.getByRole('button', { name: '660 kr' }));
    expect(args.onAmountChange).toHaveBeenLastCalledWith(660, 'monthly');
    await waitFor(() => {
      expect(impact).toHaveTextContent('En gave på 660 kr bidrar til');
    });
    expect(args.onAmountChange).toHaveBeenCalledTimes(2);

    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledTimes(1);
    expect(args.onVippsClick).toHaveBeenCalledWith(660, 'monthly');
  },
};

export const TestInvalidPresetAmounts: Story = {
  name: 'Test: Invalid Preset Amounts',
  args: {
    amounts: [
      { value: 0, label: '0 kr' },
      { value: 100, label: '100 kr' },
    ],
    defaultAmount: 0.5,
    onAmountChange: fn(),
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.queryByRole('button', { name: '0 kr' })).toBeNull();
    expect(canvas.getByRole('button', { name: '100 kr' })).toHaveAttribute('aria-pressed', 'true');
    expect(canvas.getByText(/bidrar til/)).toHaveTextContent('100 kr');
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(100, 'monthly');
  },
};

export const TestNoValidAmount: Story = {
  name: 'Test: No Valid Amount',
  args: {
    amounts: [{ value: 0, label: '0 kr' }],
    defaultAmount: 0,
    onAmountChange: fn(),
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const vipps = canvas.getByRole('button', { name: 'Gi med Vipps' });
    expect(vipps).toBeDisabled();
    expect(canvas.queryByText(/bidrar til/)).toBeNull();
    await userEvent.type(canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' }), '50');
    expect(vipps).toBeEnabled();
    await userEvent.click(vipps);
    expect(args.onVippsClick).toHaveBeenCalledWith(50, 'monthly');
  },
};

export const TestCustomPresetsWithoutDefault: Story = {
  name: 'Test: Custom Presets Without Default',
  args: {
    amounts: [
      { value: 100, label: '100 kr' },
      { value: 200, label: '200 kr' },
    ],
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: '100 kr' })).toHaveAttribute('aria-pressed', 'true');
    expect(canvas.getByText(/bidrar til/)).toHaveTextContent('100 kr');
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(100, 'monthly');
  },
};

export const TestEmptyPresets: Story = {
  name: 'Test: Empty Presets',
  args: {
    amounts: [],
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const vipps = canvas.getByRole('button', { name: 'Gi med Vipps' });
    expect(vipps).toBeDisabled();
    expect(canvas.queryByText(/bidrar til/)).toBeNull();
    await userEvent.type(canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' }), '75');
    await userEvent.click(vipps);
    expect(args.onVippsClick).toHaveBeenCalledWith(75, 'monthly');
  },
};

export const TestDefaultAmountNotAPreset: Story = {
  name: 'Test: Default Amount Not a Preset',
  args: {
    amounts: [{ value: 100, label: '100 kr' }],
    defaultAmount: 345,
    showImpactMessage: false,
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' })).toHaveValue(345);
    expect(canvas.getByRole('button', { name: '100 kr' })).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(345, 'monthly');
  },
};

export const TestDefaultAmountWithoutPresets: Story = {
  name: 'Test: Default Amount Without Presets',
  args: {
    amounts: [],
    defaultAmount: 345,
    showImpactMessage: false,
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' })).toHaveValue(345);
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(345, 'monthly');
  },
};

const ChangingAmounts = (args: DonorProps) => {
  const [amounts, setAmounts] = useState(args.amounts);
  return (
    <>
      <button type="button" onClick={() => setAmounts([{ value: 100, label: '100 kr' }])}>
        Bytt beløp
      </button>
      <Donor {...args} amounts={amounts} />
    </>
  );
};

export const TestAmountsChange: Story = {
  name: 'Test: Amounts Change',
  args: {
    showImpactMessage: false,
    onVippsClick: fn(),
  },
  render: (args) => <ChangingAmounts {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: '345 kr' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Bytt beløp' }));
    expect(canvas.getByRole('button', { name: '100 kr' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(100, 'monthly');
  },
};

export const TestAmountsChangeAfterFocus: Story = {
  name: 'Test: Amounts Change After Focus',
  args: {
    amounts: [{ value: 345, label: '345 kr' }],
    defaultAmount: 345,
    showImpactMessage: false,
    onVippsClick: fn(),
  },
  render: (args) => <ChangingAmounts {...args} />,
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const customInput = canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' });
    await userEvent.click(customInput);
    await userEvent.click(canvas.getByRole('button', { name: 'Bytt beløp' }));
    expect(customInput).toHaveValue(345);
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(345, 'monthly');
  },
};

export const TestInvalidCustomKeepsPresetPressed: Story = {
  name: 'Test: Invalid Custom Keeps Preset Pressed',
  args: {
    amounts: [{ value: 100, label: '100 kr' }],
    showImpactMessage: false,
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const preset = canvas.getByRole('button', { name: '100 kr' });
    const customInput = canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' });
    await userEvent.type(customInput, '50');
    expect(preset).toHaveAttribute('aria-pressed', 'false');
    await userEvent.clear(customInput);
    await userEvent.type(customInput, '12.7');
    expect(preset).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(100, 'monthly');
  },
};

export const TestOmittedDefaultAmount: Story = {
  name: 'Test: Omitted Default Amount',
  args: {
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: '345 kr' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(345, 'monthly');
  },
};

export const TestDefaultFrequency: Story = {
  name: 'Test: Default Frequency',
  args: {
    defaultFrequency: 'one-time',
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('tab', { name: 'En gang' })).toHaveAttribute('aria-selected', 'true');
    expect(canvas.getByRole('tabpanel')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(345, 'one-time');
  },
};

export const TestCustomAmount: Story = {
  name: 'Test: Custom Amount Input',
  args: {
    impactMessage: IMPACT_MESSAGE,
    onAmountChange: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const impact = canvas.getByText(/bidrar til at Røde Kors/);
    const customInput = canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' });

    await userEvent.type(customInput, '500');
    expect(customInput).toHaveValue(500);

    expect(args.onAmountChange).toHaveBeenNthCalledWith(1, 5, 'monthly');
    expect(args.onAmountChange).toHaveBeenNthCalledWith(2, 50, 'monthly');
    expect(args.onAmountChange).toHaveBeenNthCalledWith(3, 500, 'monthly');
    await waitFor(() => {
      expect(impact).toHaveTextContent('En gave på 500 kr bidrar til');
    });

    await userEvent.clear(customInput);
    await waitFor(() => {
      expect(impact).toHaveTextContent('En gave på 345 kr bidrar til');
    });
    expect(args.onAmountChange).toHaveBeenCalledTimes(3);
  },
};

export const TestInvalidCustomAmount: Story = {
  name: 'Test: Invalid Amount Does Not Emit Change',
  args: {
    impactMessage: IMPACT_MESSAGE,
    onAmountChange: fn(),
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const customInput = canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' });
    const impact = canvas.getByText(/bidrar til at Røde Kors/);

    await userEvent.type(customInput, '0');
    expect(customInput).toHaveValue(0);
    expect(args.onAmountChange).not.toHaveBeenCalled();

    expect(impact).toHaveTextContent('En gave på 345 kr bidrar til');

    // Only the intermediate values 1 and 12 are valid while typing 12.7.
    await userEvent.clear(customInput);
    await userEvent.type(customInput, '12.7');
    expect(args.onAmountChange).toHaveBeenCalledTimes(2);
    expect(args.onAmountChange).toHaveBeenLastCalledWith(12, 'monthly');
    expect(impact).toHaveTextContent('En gave på 345 kr bidrar til');

    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(345, 'monthly');
  },
};

// Number inputs accept scientific notation, so 1e2 must reach Vipps as 100 kr.
export const TestScientificNotationAmount: Story = {
  name: 'Test: Scientific Notation Amount',
  args: {
    impactMessage: IMPACT_MESSAGE,
    onAmountChange: fn(),
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const impact = canvas.getByText(/bidrar til at Røde Kors/);
    const customInput = canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' });

    await userEvent.type(customInput, '1e2');
    expect(args.onAmountChange).toHaveBeenLastCalledWith(100, 'monthly');
    await waitFor(() => {
      expect(impact).toHaveTextContent('En gave på 100 kr bidrar til');
    });

    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledWith(100, 'monthly');
  },
};
export const TestFrequencySwitch: Story = {
  name: 'Test: Frequency Tab Switch',
  args: {
    impactMessage: IMPACT_MESSAGE,
    onAmountChange: fn(),
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const oneTimeTab = canvas.getByRole('tab', { name: 'En gang' });
    const monthlyTab = canvas.getByRole('tab', { name: 'Hver måned' });

    expect(monthlyTab).toHaveAttribute('aria-selected', 'true');
    expect(oneTimeTab).toHaveAttribute('aria-selected', 'false');

    await userEvent.click(oneTimeTab);
    await waitFor(() => {
      expect(oneTimeTab).toHaveAttribute('aria-selected', 'true');
    });
    expect(args.onAmountChange).toHaveBeenLastCalledWith(345, 'one-time');

    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenLastCalledWith(345, 'one-time');

    await userEvent.click(canvas.getByRole('button', { name: '220 kr' }));
    await userEvent.click(monthlyTab);
    await waitFor(() => {
      expect(monthlyTab).toHaveAttribute('aria-selected', 'true');
    });
    expect(args.onAmountChange).toHaveBeenLastCalledWith(220, 'monthly');
  },
};

export const TestPaymentCallbacks: Story = {
  name: 'Test: Vipps And Avtalegiro Callbacks',
  args: {
    impactMessage: IMPACT_MESSAGE,
    onVippsClick: fn(),
    onAvtalegiroClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole('button', { name: 'Gi med Vipps' }));
    expect(args.onVippsClick).toHaveBeenCalledTimes(1);
    expect(args.onVippsClick).toHaveBeenCalledWith(345, 'monthly');

    await userEvent.click(canvas.getByRole('link', { name: 'Gi med avtalegiro' }));
    expect(args.onAvtalegiroClick).toHaveBeenCalledTimes(1);
  },
};

export const TestKeyboardOperability: Story = {
  name: 'Test: Keyboard Operability',
  args: {
    impactMessage: IMPACT_MESSAGE,
    onAmountChange: fn(),
    onVippsClick: fn(),
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    const preset660 = canvas.getByRole('button', { name: '660 kr' });
    preset660.focus();
    expect(preset660).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(args.onAmountChange).toHaveBeenLastCalledWith(660, 'monthly');

    await userEvent.tab();
    const customInput = canvas.getByRole('spinbutton', { name: 'Valgfritt beløp' });
    expect(customInput).toHaveFocus();

    await userEvent.keyboard('250');
    expect(args.onAmountChange).toHaveBeenLastCalledWith(250, 'monthly');

    await userEvent.tab();
    const vippsButton = canvas.getByRole('button', { name: 'Gi med Vipps' });
    expect(vippsButton).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(args.onVippsClick).toHaveBeenCalledTimes(1);
    expect(args.onVippsClick).toHaveBeenCalledWith(250, 'monthly');
  },
};
