import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  getAssociatedTokenAddressSync,
  TOKEN_2022_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import axios from "axios";
import nacl from "tweetnacl";
import * as fs from "fs";
import * as path from "path";
import dotenv from "dotenv";
import bs58 from "bs58";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const TXLINE_BASE_URL = "https://txline.txodds.com";
const RPC_URL = "https://api.mainnet-beta.solana.com";
const PROGRAM_ID = new PublicKey("9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA");
const TXL_TOKEN_MINT = new PublicKey("Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL");

// Free tier real-time World Cup
const SERVICE_LEVEL_ID = 12; // u16
const WEEKS = 4;             // u8
const SELECTED_LEAGUES: number[] = [];

function loadKeypair(): Keypair {
  const privateKey = process.env.SOLANA_PRIVATE_KEY;
  if (!privateKey) throw new Error("SOLANA_PRIVATE_KEY not set in .env");
  try {
    return Keypair.fromSecretKey(bs58.decode(privateKey));
  } catch {
    return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(privateKey)));
  }
}

function updateEnvFile(envPath: string, key: string, value: string) {
  let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf-8") : "";
  const regex = new RegExp(`^${key}=.*$`, "m");
  if (regex.test(content)) {
    content = content.replace(regex, `${key}=${value}`);
  } else {
    content += `\n${key}=${value}`;
  }
  fs.writeFileSync(envPath, content.trim());
}

async function main() {
  console.log("🚀 TxLINE Free Tier Setup\n");

  // ─── Load keypair ─────────────────────────────────────────────────────────
  const keypair = loadKeypair();
  console.log(`📬 Wallet: ${keypair.publicKey.toBase58()}\n`);

  // ─── Guest JWT ────────────────────────────────────────────────────────────
  console.log("🔐 Getting guest JWT...");
  const { data: authData } = await axios.post(`${TXLINE_BASE_URL}/auth/guest/start`);
  const jwt: string = authData.token;
  console.log("✅ JWT received\n");

  // ─── Derive PDAs ──────────────────────────────────────────────────────────
  const [tokenTreasuryPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("token_treasury_v2")],
    PROGRAM_ID
  );
  const tokenTreasuryVault = getAssociatedTokenAddressSync(
    TXL_TOKEN_MINT, tokenTreasuryPda, true, TOKEN_2022_PROGRAM_ID
  );
  const [pricingMatrixPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("pricing_matrix")],
    PROGRAM_ID
  );
  const userTokenAccount = getAssociatedTokenAddressSync(
    TXL_TOKEN_MINT, keypair.publicKey, false, TOKEN_2022_PROGRAM_ID
  );

  // ─── Build instruction with correct discriminator + encoding ──────────────
  // discriminator: [254, 28, 191, 138, 156, 179, 183, 53]
  // args: serviceLevelId (u16, little-endian) + weeks (u8)
  const discriminator = Buffer.from([254, 28, 191, 138, 156, 179, 183, 53]);
  const args = Buffer.alloc(3);
  args.writeUInt16LE(SERVICE_LEVEL_ID, 0); // u16 little-endian
  args.writeUInt8(WEEKS, 2);               // u8
  const data = Buffer.concat([discriminator, args]);

  const connection = new Connection(RPC_URL, "confirmed");
  const { blockhash } = await connection.getLatestBlockhash();

  const tx = new Transaction({
    recentBlockhash: blockhash,
    feePayer: keypair.publicKey,
  });

  tx.add(
    new TransactionInstruction({
      programId: PROGRAM_ID,
      keys: [
        { pubkey: keypair.publicKey,    isSigner: true,  isWritable: true  },
        { pubkey: pricingMatrixPda,     isSigner: false, isWritable: false },
        { pubkey: TXL_TOKEN_MINT,       isSigner: false, isWritable: false },
        { pubkey: userTokenAccount,     isSigner: false, isWritable: true  },
        { pubkey: tokenTreasuryVault,   isSigner: false, isWritable: true  },
        { pubkey: tokenTreasuryPda,     isSigner: false, isWritable: false },
        { pubkey: TOKEN_2022_PROGRAM_ID,        isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId,      isSigner: false, isWritable: false },
        { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID,  isSigner: false, isWritable: false },
      ],
      data,
    })
  );

  tx.sign(keypair);

  // ─── Send transaction ─────────────────────────────────────────────────────
  console.log("⛓️  Sending subscribe transaction...");
  let txSig: string;
  try {
    txSig = await connection.sendRawTransaction(tx.serialize(), {
      skipPreflight: false,
      preflightCommitment: "confirmed",
    });
    await connection.confirmTransaction(txSig, "confirmed");
    console.log(`✅ On-chain tx: ${txSig}\n`);
  } catch (err: any) {
    console.error("❌ Transaction failed:", err.message);
    process.exit(1);
  }

  // ─── Activate API token ───────────────────────────────────────────────────
  console.log("🔑 Activating API token...");
  const messageString = `${txSig}:${SELECTED_LEAGUES.join(",")}:${jwt}`;
  const message = new TextEncoder().encode(messageString);
  const sigBytes = nacl.sign.detached(message, keypair.secretKey);
  const walletSignature = Buffer.from(sigBytes).toString("base64");

  const { data: activationData } = await axios.post(
    `${TXLINE_BASE_URL}/api/token/activate`,
    { txSig, walletSignature, leagues: SELECTED_LEAGUES },
    { headers: { Authorization: `Bearer ${jwt}` } }
  );

  const apiToken: string = activationData.token || activationData;
  console.log("✅ API Token activated!\n");
console.log("🔑 TOKEN:", typeof apiToken === "string" ? apiToken : JSON.stringify(apiToken));
console.log("🔑 JWT:", jwt);

  // ─── Save to .env ─────────────────────────────────────────────────────────
  const envPath = path.resolve(__dirname, "../.env");
  updateEnvFile(envPath, "TXLINE_JWT", jwt);
  updateEnvFile(envPath, "TXLINE_API_TOKEN", typeof apiToken === "string" ? apiToken : JSON.stringify(apiToken));

  console.log("✅ .env updated!\n");
  console.log("🎉 Done! Ready to run the worker.\n");
}

main().catch((err) => {
  console.error("❌ Failed:", err.message);
  process.exit(1);
});