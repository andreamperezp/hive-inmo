/**
 * Footer común para todos los templates de email
 */
export const emailFooter = () => {
    const year = new Date().getFullYear();
    return `
        <!-- FOOTER -->
        <div class="hive-footer" style="text-align: center; color: #6E747A; font-size: 12px;">
            hive © ${year}
        </div>
        <div class="sub-footer">
    `;
};
