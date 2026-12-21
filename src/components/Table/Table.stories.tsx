import type { Meta, StoryObj, ArgTypes } from '@storybook/react-vite';
import { useState, useMemo } from 'react';
import { expect, within, userEvent } from 'storybook/test';
import { Table, TableProps } from './index';
import { Checkbox, Textfield } from '@digdir/designsystemet-react';

const meta: Meta<typeof Table> = {
  title: 'Components/Table',
  component: Table,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Table organizes and displays data in rows and columns for easy scanning and comparison.',
      },
    },
    layout: 'padded', 
  },
  argTypes: {
    zebra: {
      control: 'boolean',
      description: 'Will give the table zebra striping',
      defaultValue: false,
    },
    stickyHeader: {
      control: 'boolean',
      description: 'Will make the table header sticky',
      defaultValue: false,
    },
    border: {
      control: 'boolean',
      description: 'Will give the table a rounded border',
      defaultValue: false,
    },
    hover: {
      control: 'boolean',
      description: 'Will give the table a hover effect on rows',
      defaultValue: false,
    },
    'data-size': {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Changes size for descendant Designsystemet components.',
      defaultValue: 'md',
    },
    'data-color': {
      control: 'select',
      options: ['primary-color-red', 'secondary-color-orange', 'secondary-color-rust', 'secondary-color-pink', 'additional-color-ocean', 'additional-color-jungle', 'neutral'],
      description: 'Changes color for descendant Designsystemet components.',
      defaultValue: 'neutral',
    },
    children: { control: false },
    caption: { table: { disable: true } },
  } as ArgTypes<TableProps>,
};

export default meta;

type Story = StoryObj<typeof Table>;

const simpleData = [
  { id: 1, col1: 'Cell 1', col2: 'Cell 2', col3: 'Cell 3' },
  { id: 2, col1: 'Cell 4', col2: 'Cell 5', col3: 'Cell 6' },
  { id: 3, col1: 'Cell 7', col2: 'Cell 8', col3: 'Cell 9' },
];

const sortableData = [
  { id: 1, name: 'Lise Nordmann', email: 'lise.nordmann@example.com', phone: '68050002' },
  { id: 2, name: 'Kari Nordmann', email: 'kari.nordmann@example.com', phone: '68050008' },
  { id: 3, name: 'Ola Nordmann', email: 'ola.nordmann@example.com', phone: '68050003' },
  { id: 4, name: 'Per Nordmann', email: 'per.nordmann@example.com', phone: '68050001' },
];

export const Default: Story = {
  render: (args) => (
    <Table {...args}>
      <caption>Table caption</caption>
      <Table.Head>
        <Table.Row>
          <Table.HeaderCell scope="col">Header 1</Table.HeaderCell>
          <Table.HeaderCell scope="col">Header 2</Table.HeaderCell>
          <Table.HeaderCell scope="col">Header 3</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {simpleData.map((row) => (
          <Table.Row key={row.id}>
            <Table.Cell>{row.col1}</Table.Cell>
            <Table.Cell>{row.col2}</Table.Cell>
            <Table.Cell>{row.col3}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
      <Table.Foot>
        <Table.Row>
          <Table.Cell>Footer 1</Table.Cell>
          <Table.Cell>Footer 2</Table.Cell>
          <Table.Cell>Footer 3</Table.Cell>
        </Table.Row>
      </Table.Foot>
    </Table>
  ),
  args: {
    'data-size': 'md',
    'data-color': 'neutral',
  },
};

export const ZebraStriped: Story = {
  render: (args) => (
    <Table {...args}>
      <caption>Zebra Striped Table</caption>
      <Table.Head>
        <Table.Row>
          <Table.HeaderCell scope="col">Header 1</Table.HeaderCell>
          <Table.HeaderCell scope="col">Header 2</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {simpleData.map((row) => (
          <Table.Row key={row.id}>
            <Table.Cell>{row.col1}</Table.Cell>
            <Table.Cell>{row.col2}</Table.Cell>
          </Table.Row>
        ))}
         <Table.Row>
            <Table.Cell>Cell 10</Table.Cell>
            <Table.Cell>Cell 11</Table.Cell>
          </Table.Row>
      </Table.Body>
    </Table>
  ),
  args: {
    zebra: true,
    'data-size': 'md',
  },
  name: 'Zebra Striping',
};

export const StickyHeader: Story = {
  render: (args) => (
    // Keyboard users need focus to scroll the table. The region label tells
    // screen reader users what has focus.
    <div
      style={{ maxHeight: '200px', overflowY: 'auto', border: '1px solid var(--ds-color-neutral-border-subtle)' }}
      tabIndex={0}
      role="region"
      aria-label="Tabell med rullbart innhold"
    >
      <Table {...args}>
        <caption>Sticky Header Table (Scroll Down)</caption>
        <Table.Head>
          <Table.Row>
            <Table.HeaderCell scope="col">Header 1</Table.HeaderCell>
            <Table.HeaderCell scope="col">Header 2</Table.HeaderCell>
            <Table.HeaderCell scope="col">Header 3</Table.HeaderCell>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {/* The rows must overflow the container to demonstrate the sticky header. */}
          {[...simpleData, ...simpleData, ...simpleData, ...simpleData].map((row, index) => (
            <Table.Row key={`${row.id}-${index}`}>
              <Table.Cell>Cell {(index * 3) + 1}</Table.Cell>
              <Table.Cell>Cell {(index * 3) + 2}</Table.Cell>
              <Table.Cell>Cell {(index * 3) + 3}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  ),
  args: {
    stickyHeader: true,
    'data-size': 'md',
  },
  name: 'Sticky Header',
};

export const WithFormElements: Story = {
  render: (args) => (
    <Table {...args}>
       <caption>Table with Form Elements</caption>
      <Table.Head>
        <Table.Row>
          <Table.HeaderCell scope="col">Select</Table.HeaderCell>
          <Table.HeaderCell scope="col">Name</Table.HeaderCell>
          <Table.HeaderCell scope="col">Input</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {simpleData.map((row) => (
          <Table.Row key={row.id}>
            <Table.Cell>
              <Checkbox aria-label={`Select row ${row.id}`} />
            </Table.Cell>
            <Table.Cell>{row.col1}</Table.Cell>
            <Table.Cell>
              <Textfield aria-label={`Input for ${row.col1}`} size={10} />
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  ),
  args: {
    'data-size': 'sm',
  },
  name: 'With Form Elements',
};

export const Sortable: Story = {
  render: (args) => {
    type SortDirection = 'ascending' | 'descending' | 'none';
    type SortKey = keyof typeof sortableData[0] | null | string;

    const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'name', direction: 'ascending' });

    const sortedData = useMemo(() => {
      const sortableItems = [...sortableData];
      if (sortConfig.key !== null && sortConfig.direction !== 'none') {
        sortableItems.sort((a, b) => {
          const valA = a[sortConfig.key as keyof typeof a];
          const valB = b[sortConfig.key as keyof typeof b];
          if (valA < valB) {
            return sortConfig.direction === 'ascending' ? -1 : 1;
          }
          if (valA > valB) {
            return sortConfig.direction === 'ascending' ? 1 : -1;
          }
          return 0;
        });
      }
      return sortableItems;
    }, [sortConfig]);

    const handleSort = (key: SortKey) => {
      let direction: SortDirection = 'ascending';
      if (sortConfig.key === key && sortConfig.direction === 'ascending') {
        direction = 'descending';
      } else if (sortConfig.key === key && sortConfig.direction === 'descending') {
        direction = 'none';
        key = null;
      }
      setSortConfig({ key, direction });
    };

    return (
      <Table {...args}>
        <caption>Sortable Table</caption>
        <Table.Head>
          <Table.Row>
            {/* A sortable HeaderCell renders its own button. */}
            <Table.HeaderCell
              sort={sortConfig.key === 'name' ? sortConfig.direction : 'none'}
              onClick={() => handleSort('name')}
              scope="col"
              style={{ cursor: 'pointer' }}
            >
              Navn
            </Table.HeaderCell>
            <Table.HeaderCell
              sort={sortConfig.key === 'email' ? sortConfig.direction : 'none'}
              onClick={() => handleSort('email')}
              scope="col"
              style={{ cursor: 'pointer' }}
            >
              Epost
            </Table.HeaderCell>
            <Table.HeaderCell
              sort={sortConfig.key === 'phone' ? sortConfig.direction : 'none'}
              onClick={() => handleSort('phone')}
              scope="col"
              style={{ cursor: 'pointer' }}
            >
              Telefon
            </Table.HeaderCell>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {sortedData.map((row) => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.name}</Table.Cell>
              <Table.Cell>{row.email}</Table.Cell>
              <Table.Cell>{row.phone}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    );
  },
  args: {
    'data-size': 'md',
    hover: true,
  },
};

export const FixedTable: Story = {
  render: (args) => (
    <div style={{ overflowX: 'auto' }}>
      <Table {...args} style={{ tableLayout: 'fixed', width: 600 }}>
        <caption>Fixed Layout Table</caption>
        <Table.Head>
          <Table.Row>
            <Table.HeaderCell scope="col">Header 1</Table.HeaderCell>
            <Table.HeaderCell scope="col">Header 2</Table.HeaderCell>
            <Table.HeaderCell scope="col">Header 3</Table.HeaderCell>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {simpleData.map((row) => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.col1}</Table.Cell>
              <Table.Cell>{row.col2}</Table.Cell>
              <Table.Cell>{row.col3}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </div>
  ),
  args: {
    'data-size': 'md',
  },
  name: 'Fixed Layout',
};

export const WithBorder: Story = {
  render: (args) => (
    <Table {...args}>
      <caption>Table with Border</caption>
      <Table.Head>
        <Table.Row>
          <Table.HeaderCell scope="col">Header 1</Table.HeaderCell>
          <Table.HeaderCell scope="col">Header 2</Table.HeaderCell>
          <Table.HeaderCell scope="col">Header 3</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {simpleData.map((row) => (
          <Table.Row key={row.id}>
            <Table.Cell>{row.col1}</Table.Cell>
            <Table.Cell>{row.col2}</Table.Cell>
            <Table.Cell>{row.col3}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  ),
  args: {
    border: true,
    'data-size': 'md',
  },
  name: 'With Border',
};

export const Numbers: Story = {
  render: (args) => (
    <Table {...args}>
      <caption>Numeric Alignment</caption>
      <Table.Head>
        <Table.Row>
          <Table.HeaderCell scope="col">Produkt</Table.HeaderCell>
          <Table.HeaderCell scope="col" style={{ textAlign: 'right' }}>Antall</Table.HeaderCell>
          <Table.HeaderCell scope="col" style={{ textAlign: 'right' }}>Sum</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        <Table.Row>
          <Table.Cell>Epler</Table.Cell>
          <Table.Cell style={{ textAlign: 'right' }}>12</Table.Cell>
          <Table.Cell style={{ textAlign: 'right' }}>120,00</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.Cell>Bananer</Table.Cell>
          <Table.Cell style={{ textAlign: 'right' }}>3</Table.Cell>
          <Table.Cell style={{ textAlign: 'right' }}>42,00</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table>
  ),
  args: {
    'data-size': 'md',
  },
};


const testActivityData = [
  { id: 1, aktivitet: 'Leksehjelp', by: 'Oslo', frivillige: 12 },
  { id: 2, aktivitet: 'Besøkstjeneste', by: 'Tromsø', frivillige: 24 },
  { id: 3, aktivitet: 'Hjelpekorps', by: 'Bergen', frivillige: 31 },
];

export const TestSortableColumns: Story = {
  name: 'Test: Sortable Columns',
  render: (args) => {
    type SortKey = 'aktivitet' | 'frivillige';
    type SortDirection = 'ascending' | 'descending';
    const [sortConfig, setSortConfig] = useState<{
      key: SortKey;
      direction: SortDirection;
    } | null>(null);

    const handleSort = (key: SortKey) =>
      setSortConfig((prev) =>
        prev && prev.key === key
          ? {
              key,
              direction:
                prev.direction === 'ascending' ? 'descending' : 'ascending',
            }
          : { key, direction: 'ascending' },
      );

    const sortedData = [...testActivityData];
    if (sortConfig) {
      sortedData.sort((a, b) => {
        const valA = a[sortConfig.key];
        const valB = b[sortConfig.key];
        const compared =
          typeof valA === 'number' && typeof valB === 'number'
            ? valA - valB
            : String(valA).localeCompare(String(valB), 'no');
        return sortConfig.direction === 'ascending' ? compared : -compared;
      });
    }

    return (
      <Table {...args}>
        <caption>Aktiviteter i Røde Kors</caption>
        <Table.Head>
          <Table.Row>
            <Table.HeaderCell
              scope="col"
              sort={
                sortConfig?.key === 'aktivitet' ? sortConfig.direction : 'none'
              }
              onClick={() => handleSort('aktivitet')}
            >
              Aktivitet
            </Table.HeaderCell>
            <Table.HeaderCell scope="col">By</Table.HeaderCell>
            <Table.HeaderCell
              scope="col"
              sort={
                sortConfig?.key === 'frivillige' ? sortConfig.direction : 'none'
              }
              onClick={() => handleSort('frivillige')}
            >
              Frivillige
            </Table.HeaderCell>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {sortedData.map((row) => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.aktivitet}</Table.Cell>
              <Table.Cell>{row.by}</Table.Cell>
              <Table.Cell>{row.frivillige}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    );
  },
  args: {
    'data-size': 'md',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole('table', { name: 'Aktiviteter i Røde Kors' });

    const activityHeader = within(table).getByRole('columnheader', {
      name: 'Aktivitet',
    });
    const cityHeader = within(table).getByRole('columnheader', { name: 'By' });
    const volunteersHeader = within(table).getByRole('columnheader', {
      name: 'Frivillige',
    });

    const getBodyRows = () => {
      const [, tbody] = within(table).getAllByRole('rowgroup');
      return within(tbody!).getAllByRole('row');
    };
    const firstRowText = (cellIndex: number) =>
      within(getBodyRows()[0]!).getAllByRole('cell')[cellIndex]!.textContent;

    expect(activityHeader).toHaveAttribute('aria-sort', 'none');
    expect(volunteersHeader).toHaveAttribute('aria-sort', 'none');
    expect(cityHeader).not.toHaveAttribute('aria-sort');
    expect(within(cityHeader).queryByRole('button')).not.toBeInTheDocument();

    expect(firstRowText(0)).toBe('Leksehjelp');

    await userEvent.click(within(activityHeader).getByRole('button'));
    expect(activityHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(firstRowText(0)).toBe('Besøkstjeneste');

    await userEvent.click(within(activityHeader).getByRole('button'));
    expect(activityHeader).toHaveAttribute('aria-sort', 'descending');
    expect(firstRowText(0)).toBe('Leksehjelp');

    expect(cityHeader).not.toHaveAttribute('aria-sort');

    await userEvent.click(within(volunteersHeader).getByRole('button'));
    expect(volunteersHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(activityHeader).toHaveAttribute('aria-sort', 'none');
    expect(firstRowText(2)).toBe('12');

    within(volunteersHeader).getByRole('button').focus();
    await userEvent.keyboard('{Enter}');
    expect(volunteersHeader).toHaveAttribute('aria-sort', 'descending');
    expect(firstRowText(2)).toBe('31');
    expect(firstRowText(0)).toBe('Hjelpekorps');
  },
};

export const TestTableSemantics: Story = {
  name: 'Test: Table Semantics',
  render: (args) => (
    <Table {...args}>
      <caption>Medlemsoversikt</caption>
      <Table.Head>
        <Table.Row>
          <Table.HeaderCell scope="col">Navn</Table.HeaderCell>
          <Table.HeaderCell scope="col">Lokalforening</Table.HeaderCell>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        <Table.Row>
          <Table.Cell>Kari Nordmann</Table.Cell>
          <Table.Cell>Oslo Røde Kors</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.Cell>Ola Nordmann</Table.Cell>
          <Table.Cell>Bergen Røde Kors</Table.Cell>
        </Table.Row>
      </Table.Body>
      <Table.Foot>
        <Table.Row>
          <Table.Cell>Totalt</Table.Cell>
          <Table.Cell>2 medlemmer</Table.Cell>
        </Table.Row>
      </Table.Foot>
    </Table>
  ),
  args: {
    'data-size': 'md',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const table = canvas.getByRole('table', { name: 'Medlemsoversikt' });

    const rowGroups = within(table).getAllByRole('rowgroup');
    expect(rowGroups).toHaveLength(3);

    const headers = within(table).getAllByRole('columnheader');
    expect(headers).toHaveLength(2);
    for (const header of headers) {
      expect(header).toHaveAttribute('scope', 'col');
    }

    expect(within(table).getAllByRole('row')).toHaveLength(4);

    expect(
      within(table).getByRole('cell', { name: 'Kari Nordmann' }),
    ).toBeInTheDocument();
    expect(
      within(table).getByRole('cell', { name: 'Bergen Røde Kors' }),
    ).toBeInTheDocument();
  },
};