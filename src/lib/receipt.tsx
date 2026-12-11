import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { NAMA_JENIS, tanggal } from "@/lib/labels";
import type { Loan } from "@/lib/loans";

const styles = StyleSheet.create({
  page: { padding: 50, fontSize: 11, color: "#172d26", fontFamily: "Helvetica" },
  brand: { fontSize: 11, color: "#245946", fontFamily: "Helvetica-Bold", marginBottom: 8 },
  title: { fontSize: 21, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  subtitle: { color: "#53645b", marginBottom: 22 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#dce7df", paddingVertical: 8 },
  label: { width: 133, paddingRight: 8, color: "#53645b" },
  value: { flex: 1, lineHeight: 1.4 },
  signatures: { flexDirection: "row", marginTop: 34, justifyContent: "space-between" },
  box: { width: "43%", textAlign: "center" },
  name: { borderTopWidth: 1, borderTopColor: "#91a398", paddingTop: 7, marginTop: 60 },
});

export function Receipt({ loan }: { loan: Loan }) {
  const { dokumen } = loan;
  const rows = [
    ["Jenis berkas", `${NAMA_JENIS[dokumen.jenis]} (${dokumen.jenis})`],
    ["Desa / kelurahan", dokumen.desa],
    ["Nomor / tahun", `${dokumen.nomor} / ${dokumen.tahun}`],
    ["Nama peminjam", loan.peminjam.nama],
    ["Penanggung jawab", loan.namaPenanggungJawab ?? "—"],
    ["Tanggal serah (WIB)", tanggal(loan.tglSerah, true)],
    ["Keperluan", loan.keperluan],
  ];
  return <Document title={`Tanda Terima ${loan.noPinjam}`} author="SIPEDA" language="id-ID">
    <Page size="A4" style={styles.page}>
      <Text style={styles.brand}>SIPEDA / ARSIP PERTANAHAN</Text>
      <Text style={styles.title}>Tanda Terima Peminjaman Warkah</Text>
      <Text style={styles.subtitle}>No. Peminjaman: {loan.noPinjam}</Text>
      {rows.map(([label, value]) => <View key={label} style={styles.row} wrap={false}>
        <Text style={styles.label}>{label}</Text><Text style={styles.value}>{value}</Text>
      </View>)}
      <View style={styles.signatures} wrap={false}>
        <View style={styles.box}><Text>Peminjam</Text><Text style={styles.name}>{loan.peminjam.nama}</Text></View>
        <View style={styles.box}><Text>Penanggung Jawab</Text><Text style={styles.name}>{loan.namaPenanggungJawab ?? "—"}</Text></View>
      </View>
    </Page>
  </Document>;
}
