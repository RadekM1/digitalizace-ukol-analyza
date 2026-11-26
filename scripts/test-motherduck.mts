import { z } from "zod";
import { getMotherDuckConnection } from "@/lib/motherduck";
import { prodejePapyraRowSchema } from "@/lib/prodeje-papyra-schema";

const connection = await getMotherDuckConnection();

const count = await connection.runAndReadAll("SELECT count(*) AS count FROM prodeje_papyra");
console.log("Počet řádků:", count.getRowObjectsJS()[0].count);

const sample = await connection.runAndReadAll("SELECT * FROM prodeje_papyra LIMIT 3");
console.log(z.array(prodejePapyraRowSchema).parse(sample.getRowObjectsJS()));

connection.closeSync();
