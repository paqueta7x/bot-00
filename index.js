const { 
  Client, 
  GatewayIntentBits, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  InteractionType
} = require("discord.js");

const ExcelJS = require("exceljs");
const fs = require("fs");

const client = new Client({ 
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] 
});

const TOKEN = "SEU_TOKEN_AQUI";

// IDS FIXOS
const CANAL_BOTAO = "1446201597473587282";
const CANAL_REGISTROS = "1446225881562615838";
const CARGO_SOLDADO = "1446202820834365460";

// Arquivo Excel
const ARQUIVO_EXCEL = "registros.xlsx";

client.once("ready", async () => {
  console.log(`✅ Bot REGISTRO ligado como ${client.user.tag}`);

  if (!fs.existsSync(ARQUIVO_EXCEL)) {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Registros");
    sheet.columns = [
      { header: "Número", key: "num", width: 10 },
      { header: "Nome", key: "nome", width: 25 },
      { header: "ID", key: "id", width: 10 },
      { header: "Recrutador", key: "recrutador", width: 25 },
      { header: "Discord", key: "discord", width: 25 },
      { header: "Data", key: "data", width: 20 },
    ];
    await workbook.xlsx.writeFile(ARQUIVO_EXCEL);
  }

  const canal = client.channels.cache.get(CANAL_BOTAO);
  const botao = new ButtonBuilder()
    .setCustomId("abrir_registro")
    .setLabel("REGISTRO")
    .setStyle(ButtonStyle.Success);

  canal.send({
    content: "➡️ Clique para realizar seu **REGISTRO**:",
    components: [new ActionRowBuilder().addComponents(botao)]
  });
});

// Abrir formulário
client.on("interactionCreate", async (interaction) => {

  if (interaction.isButton() && interaction.customId === "abrir_registro") {

    const modal = new ModalBuilder()
      .setCustomId("registro")
      .setTitle("REGISTRO");

    modal.addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId("nome")
          .setLabel("Nome e Sobrenome (IG)")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId("id")
          .setLabel("Seu ID")
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId("recrutador")
          .setLabel("Nome do Recrutador")
          .setStyle(TextInputStyle.Short)
          .setRequired(false)
      )
    );

    return interaction.showModal(modal);
  }

  // Envio do formulário
  if (interaction.type === InteractionType.ModalSubmit && interaction.customId === "registro") {

    const nome = interaction.fields.getTextInputValue("nome");
    const id = interaction.fields.getTextInputValue("id");
    const recrutador = interaction.fields.getTextInputValue("recrutador");

    const membro = await interaction.guild.members.fetch(interaction.user.id);

    // 🔥 REMOVIDO O BLOQUEIO QUE IMPEDIA REGISTROS DUPLICADOS!

    const btnAprovar = new ButtonBuilder()
      .setCustomId(`aprovar_${interaction.user.id}|${nome}|${id}`)
      .setLabel("✅ Aprovar")
      .setStyle(ButtonStyle.Success);

    const btnRecusar = new ButtonBuilder()
      .setCustomId(`recusar_${interaction.user.id}`)
      .setLabel("❌ Recusar")
      .setStyle(ButtonStyle.Danger);

    const canalLogs = interaction.guild.channels.cache.get(CANAL_REGISTROS);

    canalLogs.send({
      content: `
📋 **NOVO REGISTRO PENDENTE**
👤 Nome: ${nome}
🆔 ID: ${id}
🧑‍✈️ Recrutador: ${recrutador || "Não informado"}
🧾 Discord: ${interaction.user.tag}
      `,
      components: [new ActionRowBuilder().addComponents(btnAprovar, btnRecusar)]
    });

    interaction.reply({ content: "✅ Registro enviado para análise da liderança.", ephemeral: true });
  }

  // APROVAR
  if (interaction.isButton() && interaction.customId.startsWith("aprovar_")) {

    const dados = interaction.customId.replace("aprovar_", "").split("|");
    const userId = dados[0];
    const nome = dados[1];
    const id = dados[2];

    const membro = await interaction.guild.members.fetch(userId);
    const cargo = interaction.guild.roles.cache.get(CARGO_SOLDADO);

    await membro.roles.add(cargo);
    await membro.setNickname(`${nome} | ${id}`);

    // SALVAR NO EXCEL
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(ARQUIVO_EXCEL);
    const sheet = workbook.getWorksheet("Registros");

    sheet.addRow({
      num: sheet.rowCount,
      nome,
      id,
      recrutador: "Aprovado",
      discord: membro.user.tag,
      data: new Date().toLocaleString()
    });

    await workbook.xlsx.writeFile(ARQUIVO_EXCEL);

    interaction.update({
      content: "✅ **REGISTRO APROVADO COM SUCESSO!**",
      components: []
    });
  }

  // RECUSAR
  if (interaction.isButton() && interaction.customId.startsWith("recusar_")) {
    interaction.update({
      content: "❌ **REGISTRO RECUSADO!**",
      components: []
    });
  }
});

client.login(TOKEN);
