import type { Lang } from "@/i18n";
import type { LegalDoc } from "./content";

type DeletionDoc = LegalDoc & {
  request: {
    heading: string;
    instructions: string;
    action: string;
    message: string;
    loading: string;
    unavailable: string;
    retry: string;
  };
};

export const DELETION_DOCS: Record<Lang, DeletionDoc> = {
  en: {
    title: "Delete your Xpot account",
    updated: "Last updated December 1, 2026",
    intro: "You can ask Skale Club to delete your Xpot account and its associated data even if you have uninstalled the app or can't sign in.",
    request: {
      heading: "Request account deletion",
      instructions: "Open WhatsApp and send the prepared message to Xpot support. Include the phone number or email you use to sign in to Xpot so we can identify your account. We’ll verify that the account belongs to you before processing your request and follow up in the chat. Keep your passwords and SMS codes private.",
      action: "Request deletion via WhatsApp",
      message: "Hello, I’d like to delete my Xpot account and its associated data.",
      loading: "Checking whether Xpot support is available…",
      unavailable: "The WhatsApp link for deletion requests is currently unavailable. You can try again later.",
      retry: "Try again",
    },
    sections: [
      {
        heading: "What we delete",
        body: [
          "We remove your Xpot sign-in and profile details, end your active sessions, disconnect your Xphere account and revoke MCP access. We remove your visits and check-in locations, including notes, voice recordings and transcripts, and your uploaded photos and profile picture. We delete the businesses assigned to you, tasks and opportunities except where needed for the records below.",
        ],
      },
      {
        heading: "What we keep",
        body: [
          "We keep sales, sale items, consignments and related stock movements for accounting. We also keep physical inventory records for kits and pieces, and may keep tasks and opportunities linked to customer orders. Businesses with sales or consignments stay in Xpot without an owner. If retained records require a reference to your account, we replace your profile with a placeholder that has no name, phone number, email or photo.",
          "Deleted data can remain in database backups until those backups are replaced. Data already synced to an external CRM remains there until it is deleted in that CRM. Your separate Google account remains available.",
        ],
      },
    ],
  },
  pt: {
    title: "Excluir sua conta Xpot",
    updated: "Atualizada em 1º de dezembro de 2026",
    intro: "Você pode pedir à Skale Club que exclua sua conta Xpot e os dados associados mesmo se tiver desinstalado o app ou não conseguir entrar.",
    request: {
      heading: "Solicitar a exclusão da conta",
      instructions: "Abra o WhatsApp e envie a mensagem pronta ao suporte do Xpot. Informe o telefone ou e-mail que você usa para entrar no Xpot para que possamos localizar sua conta. Vamos confirmar que a conta é sua antes de processar o pedido e responder na conversa. Mantenha suas senhas e códigos de SMS em sigilo.",
      action: "Pedir exclusão pelo WhatsApp",
      message: "Olá, quero excluir minha conta Xpot e os dados associados.",
      loading: "Verificando a disponibilidade do suporte do Xpot…",
      unavailable: "O link do WhatsApp para pedidos de exclusão está indisponível no momento. Você pode tentar de novo mais tarde.",
      retry: "Tentar de novo",
    },
    sections: [
      {
        heading: "O que excluímos",
        body: [
          "Removemos seus dados de acesso e de perfil no Xpot, encerramos suas sessões ativas, desconectamos sua conta Xphere e revogamos o acesso via MCP. Excluímos suas visitas e localizações de check-in, incluindo anotações, gravações de voz e transcrições, além das fotos que você enviou e da sua foto de perfil. Excluímos as empresas sob sua responsabilidade, suas tarefas e oportunidades, exceto quando são necessárias para os registros descritos abaixo.",
        ],
      },
      {
        heading: "O que mantemos",
        body: [
          "Mantemos vendas, itens de venda, consignações e movimentos de estoque relacionados para fins contábeis. Também mantemos registros de estoque físico de kits e peças e podemos manter tarefas e oportunidades vinculadas a pedidos de clientes. As empresas com vendas ou consignações ficam no Xpot sem responsável. Quando um registro mantido precisa de uma referência à sua conta, substituímos seu perfil por um registro sem nome, telefone, e-mail ou foto.",
          "Dados excluídos podem permanecer nas cópias de segurança do banco de dados até que elas sejam substituídas. Dados já sincronizados com um CRM externo permanecem lá até serem excluídos nesse CRM. Sua conta do Google é independente e continua disponível.",
        ],
      },
    ],
  },
  es: {
    title: "Eliminar tu cuenta de Xpot",
    updated: "Actualizada el 1 de diciembre de 2026",
    intro: "Puedes pedirle a Skale Club que elimine tu cuenta de Xpot y los datos asociados aunque hayas desinstalado la app o no puedas iniciar sesión.",
    request: {
      heading: "Solicitar la eliminación de la cuenta",
      instructions: "Abre WhatsApp y envía el mensaje preparado al equipo de soporte de Xpot. Indica el teléfono o correo que usas para iniciar sesión en Xpot para que podamos identificar tu cuenta. Verificaremos que la cuenta es tuya antes de procesar la solicitud y te responderemos en el chat. Mantén en privado tus contraseñas y códigos SMS.",
      action: "Solicitar eliminación por WhatsApp",
      message: "Hola, quiero eliminar mi cuenta de Xpot y los datos asociados.",
      loading: "Verificando si el soporte de Xpot está disponible…",
      unavailable: "El enlace de WhatsApp para solicitar la eliminación no está disponible en este momento. Puedes volver a intentarlo más tarde.",
      retry: "Volver a intentar",
    },
    sections: [
      {
        heading: "Qué eliminamos",
        body: [
          "Eliminamos tus datos de acceso y de perfil en Xpot, cerramos tus sesiones activas, desconectamos tu cuenta de Xphere y revocamos el acceso por MCP. Eliminamos tus visitas y ubicaciones de check-in, incluidas las notas, grabaciones de voz y transcripciones, además de las fotos que subiste y tu foto de perfil. Eliminamos las empresas a tu cargo, las tareas y las oportunidades, salvo cuando hacen falta para los registros que se describen a continuación.",
        ],
      },
      {
        heading: "Qué conservamos",
        body: [
          "Conservamos las ventas, los artículos vendidos, las consignaciones y los movimientos de inventario relacionados para fines contables. También conservamos registros de inventario físico de kits y piezas y podemos conservar tareas y oportunidades vinculadas a pedidos de clientes. Las empresas con ventas o consignaciones permanecen en Xpot sin responsable. Cuando un registro conservado requiere una referencia a tu cuenta, sustituimos tu perfil por un registro sin nombre, número de teléfono, correo ni foto.",
          "Los datos eliminados pueden permanecer en las copias de seguridad de la base de datos hasta que se reemplacen esas copias. Los datos que ya se sincronizaron con un CRM externo permanecen allí hasta que se eliminen en ese CRM. Tu cuenta de Google es independiente y sigue disponible.",
        ],
      },
    ],
  },
};
