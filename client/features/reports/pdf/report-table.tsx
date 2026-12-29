import { Text, View } from "@react-pdf/renderer";

import { styles } from "./report-styles";

export interface PdfColumn<Row> {
  header: string;
  /** Share of the width */
  flex: number;
  align?: "right";
  isBold?: boolean;
  render: (row: Row) => string;
}

interface ReportTableProps<Row> {
  title: string;
  columns: PdfColumn<Row>[];
  rows: Row[];
  /** For tables with many amounts */
  fontSize?: number;
}

/** Continues on the next page with its header, and never splits a row */
export function ReportTable<Row>({
  title,
  columns,
  rows,
  fontSize = 8.5,
}: ReportTableProps<Row>) {
  const cellStyle = ({ flex, align }: PdfColumn<Row>) => [
    styles.cell,
    { flexGrow: flex, flexShrink: 1, flexBasis: 0 },
    ...(align === "right" ? [styles.right] : []),
  ];

  return (
    <>
      {/* Moves to the next page, and the table with it, if no rows would fit */}
      <Text style={styles.sectionTitle} minPresenceAhead={60}>
        {title}
      </Text>
      <View style={{ fontSize }}>
        <View style={styles.tableHeader} fixed>
          {columns.map((column) => (
            <Text key={column.header} style={cellStyle(column)}>
              {column.header}
            </Text>
          ))}
        </View>
        {rows.map((row, index) => (
          <View key={index} style={styles.tableRow} wrap={false}>
            {columns.map((column) => (
              <Text
                key={column.header}
                style={[
                  ...cellStyle(column),
                  ...(column.isBold ? [styles.bold] : []),
                ]}
              >
                {column.render(row)}
              </Text>
            ))}
          </View>
        ))}
      </View>
    </>
  );
}
