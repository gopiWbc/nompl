<?php

use PHPMailer\PHPMailer\PHPMailer;

require_once "vendor/autoload.php";

$response = ['status' => 'error', 'message' => 'Invalid request.'];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    // Sanitize inputs
    $firstName = isset($_POST['first_name']) ? trim($_POST['first_name']) : '';
    $lastName  = isset($_POST['last_name'])  ? trim($_POST['last_name'])  : '';
    $name      = trim($firstName . ' ' . $lastName);
    $email     = isset($_POST['email'])      ? trim($_POST['email'])      : '';

    $msgtext   = isset($_POST['message'])    ? trim($_POST['message'])    : '';

    // Validate required fields
    if ($firstName === '' || $lastName === '' || $email === '' || $msgtext === '') {
        $response['status']  = 'error';
        $response['message'] = 'Please fill in all required fields.';
        header('Content-Type: application/json');
        echo json_encode($response);
        exit;
    }

    // Validate email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $response['status']  = 'error';
        $response['message'] = 'Please enter a valid email address.';
        header('Content-Type: application/json');
        echo json_encode($response);
        exit;
    }



    $mail = new PHPMailer(true);
    $mail->SMTPDebug = 0;

    try {
        $mail->isSMTP();
        $mail->Host       = 'smtp.titan.email';
        $mail->Port       = 587;
        $mail->SMTPSecure = 'tls';
        $mail->SMTPAuth   = true;
        $mail->Username   = "info@visakanlodge.com";
        $mail->Password   = "Welcome2vis#";
        $mail->setFrom('info@visakanlodge.com', 'Na');
        $mail->addAddress('pandihari@wbcsoftwarelab.com', 'NOMPL');
        $mail->isHTML(true);
        $mail->Subject = 'New Website Enquiry - ' . htmlspecialchars($name);
        $mail->addEmbeddedImage(__DIR__ . '/assets/img/nompl-www-logo.png', 'anjali_logo');

        $message = '<html><body><div style="background: #ededed; padding-bottom: 15px; padding-top: 15px;">
<center>
<div style="max-width: 600px; margin: 0 auto; font-family: Arial, Helvetica, sans-serif; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); text-align: left;">
    <div style="background-color: #ffffff; padding: 25px 20px; text-align: center; border-bottom: 4px solid #ce1212;">
        <img src="cid:anjali_logo" alt="Anjali Retail" style="max-height: 80px; height: auto; border: none; outline: none; text-decoration: none;">
    </div>
    <div style="padding: 30px 25px;">
        <h2 style="margin-top: 0; color: #333333; font-size: 20px; border-bottom: 2px solid #f0f0f0; padding-bottom: 10px;">New Website Enquiry</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 15px;">
            <tr>
                <td style="padding: 12px 10px; border-bottom: 1px solid #eeeeee; width: 35%; font-weight: 600; color: #333333;">Name</td>
                <td style="padding: 12px 10px; border-bottom: 1px solid #eeeeee; color: #555555;">' . htmlspecialchars($name) . '</td>
            </tr>
            <tr>
                <td style="padding: 12px 10px; border-bottom: 1px solid #eeeeee; font-weight: 600; color: #333333;">Email</td>
                <td style="padding: 12px 10px; border-bottom: 1px solid #eeeeee; color: #555555;"><a href="mailto:' . htmlspecialchars($email) . '" style="color: #ce1212; text-decoration: none;">' . htmlspecialchars($email) . '</a></td>
            </tr>

            <tr>
                <td style="padding: 15px 10px 5px 10px; font-weight: 600; color: #333333; vertical-align: top;" colspan="2">Message:</td>
            </tr>
            <tr>
                <td colspan="2" style="padding: 15px; color: #444444; background-color: #f9f9f9; border-radius: 6px; border: 1px solid #e5e5e5; line-height: 1.6;">' . nl2br(htmlspecialchars($msgtext)) . '</td>
            </tr>
        </table>
    </div>
    <div style="background-color: #f8f8f8; padding: 15px; text-align: center; color: #888888; font-size: 13px; border-top: 1px solid #eeeeee;">
        A new enquiry has been submitted via the Nataraja Oil Mills Private limited website.
    </div>
</div>
</center>
</div></body></html>';

        $mail->Body = $message;

        if ($mail->send()) {
            $response['status']  = 'success';
            $response['message'] = 'Thank you! Your message has been sent successfully. We\'ll get back to you soon.';
        } else {
            $response['status']  = 'error';
            $response['message'] = 'Unable to send your message. Please try again later.';
        }
    } catch (Exception $e) {
        $response['status']  = 'error';
        $response['message'] = 'Message could not be sent. Mailer Error: ' . $mail->ErrorInfo;
    }
}

header('Content-Type: application/json');
echo json_encode($response);
?>