<?php
declare(strict_types=1);

// JSON response helper
function respond(int $code, array $payload): void {
  http_response_code($code);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode($payload, JSON_UNESCAPED_UNICODE);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  respond(405, ['ok' => false, 'message' => 'Method not allowed']);
}

$cfg = require __DIR__ . '/config.php';
require __DIR__ . '/db.php';

// Composer autoload (PHPMailer)
$autoload = dirname(__DIR__) . '/vendor/autoload.php';
if (!file_exists($autoload)) {
  respond(500, ['ok' => false, 'message' => 'Chybí vendor/autoload.php. Spusť: composer require phpmailer/phpmailer']);
}
require $autoload;

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

// Read JSON body
$raw = file_get_contents('php://input') ?: '';
$data = json_decode($raw, true);
if (!is_array($data)) {
  respond(400, ['ok' => false, 'message' => 'Neplatná data.']);
}

// Extract + trim
$name = trim((string)($data['name'] ?? ''));
$email = trim((string)($data['email'] ?? ''));
$message = trim((string)($data['message'] ?? ''));

$honeypot = trim((string)($data['website'] ?? ''));
$ts = trim((string)($data['ts'] ?? ''));

// Anti-spam: honeypot must be empty
if ($honeypot !== '') {
  respond(200, ['ok' => true, 'message' => 'OK']); // “tichá” odpověď pro boty
}

// Validate
if (mb_strlen($name) < 2 || mb_strlen($name) > 120) {
  respond(400, ['ok' => false, 'message' => 'Jméno musí mít 2–120 znaků.']);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 190) {
  respond(400, ['ok' => false, 'message' => 'E-mail není validní.']);
}
if (mb_strlen($message) < 10) {
  respond(400, ['ok' => false, 'message' => 'Zpráva je příliš krátká.']);
}

// Anti-spam: time to fill
$timeMs = null;
if ($ts !== '' && ctype_digit($ts)) {
  $timeMs = (int)(microtime(true) * 1000) - (int)$ts;
  if ($timeMs < (int)$cfg['spam']['min_time_ms']) {
    respond(429, ['ok' => false, 'message' => 'Zkus to prosím znovu (ochrana proti spamu).']);
  }
}

// IP + UA
$ip = $_SERVER['REMOTE_ADDR'] ?? null;
$ua = $_SERVER['HTTP_USER_AGENT'] ?? null;

// Rate limiting by IP
try {
  $pdo = db();

  if ($ip) {
    $windowMin = (int)$cfg['spam']['window_minutes'];
    $max = (int)$cfg['spam']['max_per_window'];

    $stmt = $pdo->prepare("
      SELECT COUNT(*) AS c
      FROM contact_messages
      WHERE ip = :ip AND created_at >= (NOW() - INTERVAL :mins MINUTE)
    ");
    // MySQL nepodporuje bind pro INTERVAL value jako string, tak to řešíme bezpečně přes int a CONCAT:
    // jednodušší varianta: připravit SQL s pevnou hodnotou. Zde uděláme bezpečně jinak:
    // -> použijeme integer vložený do query (po kontrole)
    $stmt = $pdo->prepare("
      SELECT COUNT(*) AS c
      FROM contact_messages
      WHERE ip = :ip AND created_at >= (NOW() - INTERVAL {$windowMin} MINUTE)
    ");
    $stmt->execute([':ip' => $ip]);
    $count = (int)($stmt->fetch()['c'] ?? 0);

    if ($count >= $max) {
      respond(429, ['ok' => false, 'message' => 'Příliš mnoho zpráv. Zkus to za chvíli.']);
    }
  }

  // Insert message (pending)
  $meta = [
    'ref' => $_SERVER['HTTP_REFERER'] ?? null,
    'lang' => $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? null,
  ];

  $stmt = $pdo->prepare("
    INSERT INTO contact_messages (name, email, message, ip, user_agent, email_status, email_error, time_ms, meta_json)
    VALUES (:name, :email, :message, :ip, :ua, 'pending', NULL, :time_ms, :meta)
  ");
  $stmt->execute([
    ':name' => $name,
    ':email' => $email,
    ':message' => $message,
    ':ip' => $ip,
    ':ua' => $ua ? mb_substr($ua, 0, 255) : null,
    ':time_ms' => $timeMs,
    ':meta' => json_encode($meta, JSON_UNESCAPED_UNICODE),
  ]);

  $id = (int)$pdo->lastInsertId();

  // Send email via SMTP
  $mail = new PHPMailer(true);
  try {
    $m = $cfg['mail'];

    $mail->CharSet = 'UTF-8';
    $mail->isSMTP();
    $mail->Host = $m['host'];
    $mail->SMTPAuth = true;
    $mail->Username = $m['username'];
    $mail->Password = $m['password'];
    $mail->Port = (int)$m['port'];

    if ($m['secure'] === 'ssl') {
      $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
    } else {
      $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    }

    $mail->setFrom($m['from_email'], $m['from_name']);
    $mail->addAddress($m['to_email'], $m['to_name']);

    // reply-to = návštěvník
    $mail->addReplyTo($email, $name);

    $mail->Subject = "Nová zpráva z webu (ID #{$id})";
    $safeMsg = htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

    $mail->isHTML(true);
    $mail->Body = "
      <h2>Nová zpráva z kontaktu</h2>
      <p><strong>ID:</strong> #{$id}</p>
      <p><strong>Jméno:</strong> ".htmlspecialchars($name, ENT_QUOTES, 'UTF-8')."</p>
      <p><strong>E-mail:</strong> ".htmlspecialchars($email, ENT_QUOTES, 'UTF-8')."</p>
      <p><strong>IP:</strong> ".htmlspecialchars((string)$ip, ENT_QUOTES, 'UTF-8')."</p>
      <hr>
      <p style='white-space:pre-wrap;line-height:1.6'>{$safeMsg}</p>
    ";
    $mail->AltBody = "ID #{$id}\nJméno: {$name}\nE-mail: {$email}\nIP: {$ip}\n\n{$message}";

    $mail->send();

    // Update DB: sent
    $upd = $pdo->prepare("UPDATE contact_messages SET email_status='sent', email_error=NULL WHERE id=:id");
    $upd->execute([':id' => $id]);

    respond(200, ['ok' => true, 'message' => 'Zpráva odeslána.']);
  } catch (Exception $e) {
    // Update DB: failed
    $err = mb_substr($e->getMessage(), 0, 255);
    $upd = $pdo->prepare("UPDATE contact_messages SET email_status='failed', email_error=:err WHERE id=:id");
    $upd->execute([':id' => $id, ':err' => $err]);

    respond(500, ['ok' => false, 'message' => 'Zprávu se nepodařilo odeslat e-mailem. Zkus to prosím později.']);
  }

} catch (Throwable $t) {
  respond(500, ['ok' => false, 'message' => 'Server error.']);
}
