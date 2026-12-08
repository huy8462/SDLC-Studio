/* Sinh từ docs/DDD/api/openapi.yaml bằng tools/dev/gen-web-api.mjs (openapi-typescript).
 * Không sửa tay. */
export interface paths {
    "/api/v1/session": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Phiên hiện tại và trạng thái thiết lập */
        get: operations["getSession"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/session/exchange": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Đổi mã khởi động dùng một lần lấy cookie phiên */
        post: operations["exchangeToken"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/setup": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tạo người dùng cục bộ ở lần chạy đầu */
        post: operations["completeSetup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/doctor": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kiểm tra các công cụ ngoài cần có và phiên bản của chúng */
        get: operations["runDoctor"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/settings/ui-language": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Đổi ngôn ngữ giao diện */
        put: operations["setUiLanguage"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/domain-packs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Danh sách gói miền của bản cài đặt */
        get: operations["listDomainPacks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/domain-packs/{pack}/glossary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Bảng thuật ngữ của gói miền */
        get: operations["getGlossary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/connection": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cấu hình kết nối Claude, không trả về khóa */
        get: operations["getConnection"];
        /** Lưu cách kết nối, danh sách mô hình, bảng đơn giá; kiểm tra kết nối khi lưu */
        put: operations["saveConnection"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/connection/test": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Kiểm tra kết nối bằng một lần gọi tối thiểu */
        post: operations["testConnection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Danh sách dự án người dùng có quyền */
        get: operations["listProjects"];
        put?: never;
        /** Tạo dự án và cấu trúc thư mục trong repo */
        post: operations["createProject"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cấu hình dự án */
        get: operations["getProject"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Sửa tên, mô tả, mức rủi ro, pha hiện tại, tham số */
        patch: operations["updateProject"];
        trace?: never;
    };
    "/api/v1/projects/{projectId}/overview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** 8 giai đoạn, trạng thái cổng, CR đang mở, lần chạy gần nhất */
        get: operations["getProjectOverview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gate-config": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Sửa vai trò ký của từng cổng */
        put: operations["saveGateConfig"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/agent-models": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Chọn mô hình cho từng loại tác tử */
        put: operations["saveAgentModels"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Người dùng và vai trò trong dự án */
        get: operations["listUsers"];
        put?: never;
        /** Thêm người dùng vào dự án (từ Pha 3) */
        post: operations["addUser"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/users/{userId}/roles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Gán vai trò và vai trò ký */
        put: operations["assignRoles"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/audit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tra cứu bản ghi lưu vết theo khoảng thời gian */
        get: operations["listAudit"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/stages/{stage}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tài liệu, trạng thái cổng, lần chạy và thao tác của một giai đoạn */
        get: operations["getStageWorkspace"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Danh sách tài liệu, lọc theo giai đoạn */
        get: operations["listDocuments"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents/{docId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tài liệu theo mục, mục lục, mã, ba trạng thái thông tin */
        get: operations["getDocument"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents/{docId}/sections/{sectionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Lưu một mục: ghi tệp, commit, chạy lại kiểm tra truy vết */
        put: operations["saveSection"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents/{docId}/codes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Cấp mã kế tiếp cho một mục mới */
        post: operations["allocateCode"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents/{docId}/items/{code}/retire": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Bỏ một mục có mã, giữ mã với ghi chú */
        post: operations["retireItem"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents/{docId}/versions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các phiên bản và bảng ghi nhận thay đổi */
        get: operations["listVersions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents/{docId}/diff": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Khác biệt giữa hai phiên bản theo mục */
        get: operations["compareVersions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/open-items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Điểm mở và nội dung chờ xác nhận của cả dự án */
        get: operations["listOpenItems"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/trace/check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chạy kiểm tra truy vết trên commit hiện tại */
        post: operations["checkTrace"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/trace/report": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Xem kết quả kiểm tra truy vết (chỉ đọc, mọi quyền; CR số 16) */
        get: operations["getTraceReport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/trace/matrix": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Ma trận truy vết theo tầng, lọc theo pha và theo chỗ thiếu */
        get: operations["getTraceMatrix"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/trace/codes/{code}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Một mã và mọi mã nối với nó ở tầng trước, tầng sau */
        get: operations["getCodeNeighbors"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/trace/codes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tìm mã theo tiền tố hoặc theo từ trong phát biểu */
        get: operations["searchCodes"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Trạng thái 8 cổng */
        get: operations["listGates"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates/{gate}/submissions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các lần nộp của một cổng */
        get: operations["listSubmissions"];
        put?: never;
        /** Nộp vào cổng: tăng phiên bản, chạy CHK, khi đạt thì chạy review */
        post: operations["submitToGate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates/{gate}/submissions/{seq}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kết quả từng CHK và từng vi phạm */
        get: operations["getSubmission"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates/{gate}/submissions/{seq}/review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Danh sách điểm gắn cờ và cách xử lý */
        get: operations["getReview"];
        put?: never;
        /** Chạy lại tác tử review cho lần nộp */
        post: operations["runReview"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates/{gate}/submissions/{seq}/flags/{flagId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Chọn cách xử lý cho một điểm gắn cờ */
        put: operations["resolveFlag"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates/{gate}/submissions/{seq}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Duyệt: ghi hồ sơ ký cho một vai trò ký */
        post: operations["approveSubmission"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates/{gate}/submissions/{seq}/return": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Trả lại kèm lý do */
        post: operations["returnSubmission"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/gates/{gate}/signoffs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Lịch sử hồ sơ ký và hiệu lực của từng hồ sơ */
        get: operations["listSignoffs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/exports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các bản xuất đã tạo */
        get: operations["listExports"];
        put?: never;
        /** Xuất tài liệu, bảng đặc tả hoặc ma trận truy vết */
        post: operations["createExport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/exports/{exportId}/file": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tải tệp của bản xuất */
        get: operations["downloadExport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/documents/{docId}/translation": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các mục của bản dịch đã lệch so với bản gốc */
        get: operations["getTranslationStatus"];
        put?: never;
        /** Chạy tác tử dịch cho các mục chưa đồng bộ */
        post: operations["translateDocument"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/crs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Danh sách CR, lọc theo trạng thái */
        get: operations["listCrs"];
        put?: never;
        /** Tạo CR */
        post: operations["createCr"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/crs/impact-preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tính danh sách tác động từ các mã bị thay đổi, chưa lưu */
        post: operations["previewImpact"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/crs/{crCode}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Chi tiết CR, tác động và tiến độ ký lại */
        get: operations["getCr"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/crs/{crCode}/impact": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Thêm hoặc bớt dòng tác động kèm lý do, khi CR còn Mới */
        put: operations["editImpact"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/crs/{crCode}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Duyệt CR: mở lại các cổng trong danh sách tác động */
        post: operations["approveCr"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/crs/{crCode}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Từ chối CR kèm lý do */
        post: operations["rejectCr"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/runs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các lần chạy tác tử */
        get: operations["listRuns"];
        put?: never;
        /** Chạy tác tử của một giai đoạn */
        post: operations["startRun"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/runs/{runId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Một lần chạy và các đơn vị đã xử lý */
        get: operations["getRun"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/runs/{runId}/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Luồng sự kiện tiến độ */
        get: operations["streamRunEvents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/runs/{runId}/stop": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Dừng tác tử, giữ các đơn vị đã commit */
        post: operations["stopRun"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/reports/usage": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Thời gian chạy, lượng sử dụng, chi phí theo giai đoạn */
        get: operations["getUsageReport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/reports/gates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Số lần nộp, tỷ lệ qua cổng ngay lần đầu, thời gian chờ ký */
        get: operations["getGateReport"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/evals": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các lần chạy bộ đề và kết quả theo giai đoạn */
        get: operations["listEvalRuns"];
        put?: never;
        /** Chạy bộ đề (cùng lõi với API-05) */
        post: operations["startEvalRun"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/evals/{evalRunId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kết quả một lần chạy, so với lần trước */
        get: operations["getEvalRun"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/idea": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Phiếu ý tưởng */
        get: operations["getIdeaBrief"];
        /** Lưu phiếu ý tưởng */
        put: operations["saveIdeaBrief"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/idea/attachments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Đính kèm tệp cho phiếu ý tưởng */
        post: operations["uploadIdeaAttachment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/questions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Câu hỏi làm rõ */
        get: operations["listClarifyQuestions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/questions/{questionId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Trả lời hoặc bỏ qua một câu hỏi kèm lý do */
        put: operations["answerClarifyQuestion"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/sources": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Nguồn, số liệu và nhận định của báo cáo thị trường */
        get: operations["listSources"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/sources/{sourceId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Đánh dấu nguồn "không dùng" hoặc dùng lại */
        put: operations["markSource"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/sources/check-links": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Kiểm tra từng đường dẫn nguồn qua API-06 */
        post: operations["checkSourceLinks"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/review-done": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Ghi nhận đã rà soát xong báo cáo thị trường */
        post: operations["completeMarketReview"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/open-items/{itemId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Chọn phương án cho một điểm mở */
        put: operations["decideOpenItem"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s1/brd/split": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tách BRD thành BRD tổng quan và các BRD chi tiết */
        post: operations["splitBrd"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/brd-review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Báo cáo đánh giá BRD và câu hỏi */
        get: operations["getBrdReview"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/brd-review/{lineId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Trả lời một câu hỏi của báo cáo đánh giá */
        put: operations["answerBrdReviewLine"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/brd-review/{lineId}/cr": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mở biểu mẫu CR trên BRD đã điền sẵn từ một câu hỏi */
        post: operations["createCrFromReviewLine"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/functions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Phạm vi theo pha và danh sách chức năng */
        get: operations["listFunctions"];
        /** Sửa danh sách chức năng trước khi duyệt */
        put: operations["saveFunctions"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/functions/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Duyệt danh sách chức năng */
        post: operations["approveFunctions"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/sections/{sectionId}/rewrite": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Yêu cầu tác tử viết lại một mục */
        post: operations["rewriteSection"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/vague-words": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Quét từ mơ hồ trong phát biểu FR, BR, NFR */
        get: operations["scanVagueWords"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/examples/recompute": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tính lại mọi ví dụ số bằng bộ tính tất định */
        post: operations["recomputeExamples"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s2/diagrams/render": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Vẽ sơ đồ từ mô tả văn bản */
        post: operations["renderDiagram"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/constraints": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Ràng buộc kỹ thuật */
        get: operations["listConstraints"];
        /** Lưu danh sách ràng buộc */
        put: operations["saveConstraints"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/options": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Phương án kiến trúc và bảng so sánh theo NFR */
        get: operations["listArchOptions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/options/{optionId}/ratings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Sửa mức đáp ứng NFR của một phương án */
        put: operations["saveOptionRatings"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/options/{optionId}/choose": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chọn phương án, tạo ADR ở trạng thái Đã chọn */
        post: operations["chooseArchOption"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/adrs/{adr}/supersede": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Thay một ADR Đã chọn bằng ADR mới */
        post: operations["supersedeAdr"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/assignment": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Bảng gán FR, NFR vào CMP và thống kê */
        get: operations["getAssignment"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/assignment/{fr}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Sửa gán một FR vào CMP (ghi đè trong quy tắc gán, sinh lại bảng gán của TSD; CR số 16) */
        put: operations["saveFrAssignment"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/data-model": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Thực thể, thuộc tính và sơ đồ quan hệ đọc từ DDD */
        get: operations["getDataModel"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/api-diff": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Đối chiếu đặc tả API chi tiết với SRS */
        post: operations["compareApiSpec"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/integrations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Hợp đồng tích hợp theo mã API của SRS và thao tác của từng hợp đồng (CR số 16) */
        get: operations["listIntegrationApis"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s3/threats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Mô hình mối đe dọa đọc từ TSD */
        get: operations["listThreats"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/tokens": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Bộ quy chuẩn giao diện và trạng thái duyệt */
        get: operations["getDesignTokens"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/tokens/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Duyệt bộ quy chuẩn giao diện */
        post: operations["approveDesignTokens"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/flows": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Luồng màn hình theo UC */
        get: operations["listScreenFlows"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/screens": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** SCR, trạng thái thiết kế và khác biệt trường so với SRS */
        get: operations["listScreenDesigns"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/screens/{scr}/revise": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Yêu cầu tác tử sửa một màn hình */
        post: operations["reviseScreen"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/capture": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chụp ảnh và kiểm tra khả năng truy cập cho mọi SCR */
        post: operations["captureScreens"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/screenshots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Thư viện ảnh chụp */
        get: operations["listScreenshots"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/a11y": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kết quả kiểm tra khả năng truy cập gần nhất */
        get: operations["listA11yViolations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/comments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Nhận xét trên prototype */
        get: operations["listDesignComments"];
        put?: never;
        /** Ghi một nhận xét trên một màn hình */
        post: operations["addDesignComment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/comments/{commentId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Chọn cách xử lý cho một nhận xét */
        put: operations["resolveDesignComment"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s4/import": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Nhập thiết kế từ công cụ ngoài (Pha 4) */
        post: operations["importDesign"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/plans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kế hoạch công việc theo đợt */
        get: operations["listWorkPlans"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/plans/{planId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kế hoạch triển khai chi tiết của đợt kèm bảng phủ thiết kế và tiến độ */
        get: operations["getWorkPlan"];
        /** Sửa phần tổng quan và mục thiết kế để lại của kế hoạch */
        put: operations["saveWorkPlan"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/plans/{planId}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Duyệt kế hoạch công việc hoặc bản sửa đổi đang mở */
        post: operations["approveWorkPlan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/plans/{planId}/revisions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Mở bản sửa đổi của kế hoạch đã duyệt */
        post: operations["openPlanRevision"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/plans/{planId}/revisions/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Hủy bản sửa đổi chưa duyệt */
        delete: operations["cancelPlanRevision"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Bảng TSK */
        get: operations["listTasks"];
        /** Sửa, gộp, tách, sắp lại TSK và bước thực hiện, trước khi duyệt hoặc trong bản sửa đổi */
        put: operations["saveTasks"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks/{tsk}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Chi tiết TSK, bước thực hiện, gói ngữ cảnh, kết quả kiểm tra */
        get: operations["getTask"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks/{tsk}/context": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Thêm, bớt mục của gói ngữ cảnh trước khi giao */
        put: operations["editContextPack"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks/{tsk}/assign": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Giao TSK cho tác tử code qua API-08 */
        post: operations["assignTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks/{tsk}/checks": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chạy các kiểm tra của TSK qua API-09 */
        post: operations["runTaskChecks"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks/{tsk}/accept": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Nhận TSK: gộp nhánh vào nhánh chính */
        post: operations["acceptTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks/{tsk}/return": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Trả lại TSK kèm lý do */
        post: operations["returnTask"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tasks/{tsk}/confirm-review": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Xác nhận đã rà TSK mang dấu cần rà lại */
        post: operations["confirmTaskReview"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/trace": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Mỗi FR: các TSK, tệp mã nguồn, unit test */
        get: operations["getCodeTrace"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tools": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cấu hình công cụ kiểm tra */
        get: operations["getToolConfig"];
        /** Lưu cấu hình công cụ kiểm tra */
        put: operations["saveToolConfig"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s5/tools/test": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chạy thử một cấu hình công cụ kiểm tra */
        post: operations["testToolConfig"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/test-cases/approval": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Trạng thái duyệt bộ test case và các lần sửa kết quả mong đợi */
        get: operations["getTestCaseApproval"];
        put?: never;
        /** Duyệt bộ test case */
        post: operations["approveTestCases"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/test-cases/{tc}/expected": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Sửa kết quả mong đợi sau khi duyệt, kèm lý do */
        post: operations["editExpectedResult"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/coverage": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Ma trận độ phủ FR, BR, SCR, API theo TC */
        get: operations["getTestCoverage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/runs": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các đợt chạy SIT */
        get: operations["listTestRuns"];
        put?: never;
        /** Chạy một đợt SIT trên một bản build */
        post: operations["startTestRun"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/runs/{sitRunId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kết quả từng TC của một đợt */
        get: operations["getTestRun"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/runs/{sitRunId}/results/{tc}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Nhập kết quả thủ công theo từng bước */
        put: operations["saveManualResult"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/defects": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Sổ lỗi */
        get: operations["listDefects"];
        put?: never;
        /** Tạo DEF */
        post: operations["createDefect"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/defects/{def}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chuyển trạng thái DEF */
        post: operations["changeDefectStatus"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/uat": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kịch bản UAT và kết quả theo UC */
        get: operations["listUatResults"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/uat/{uc}/start": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Bắt đầu phiên UAT của một UC */
        post: operations["startUat"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/uat/{uc}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Ghi kết quả từng bước UAT */
        put: operations["saveUatResult"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/acceptance": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Lập biên bản nghiệm thu từ kết quả SIT, UAT */
        post: operations["composeAcceptanceReport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/evidence": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Tải lên tệp bằng chứng (PNG, JPEG, PDF, TXT, tối đa 10 MB), lưu theo mã băm */
        post: operations["uploadEvidence"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s6/evidence/{evidenceId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tải về tệp bằng chứng */
        get: operations["downloadEvidence"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/environments": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Môi trường của dự án */
        get: operations["listEnvironments"];
        /** Khai báo môi trường */
        put: operations["saveEnvironments"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/infra-check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Đối chiếu mô tả hạ tầng với CMP, công nghệ của TSD; quét thông tin bí mật */
        get: operations["checkInfra"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/perf": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kết quả hiệu năng theo NFR */
        get: operations["listPerfResults"];
        put?: never;
        /** Chạy kịch bản tải qua API-11 */
        post: operations["runPerfTest"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/perf/scenarios": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kịch bản tải theo NFR (ngưỡng, chỉ số, tải) */
        get: operations["listPerfScenarios"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/permits": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Văn bản cho phép pentest */
        get: operations["listPermits"];
        put?: never;
        /** Ghi nhận văn bản cho phép kèm tệp */
        post: operations["addPermit"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/scans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Các lần quét và lần từ chối */
        get: operations["listScans"];
        put?: never;
        /** Yêu cầu quét bảo mật chủ động qua API-12 */
        post: operations["requestScan"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/pentest-reports": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Nhập báo cáo pentest của đơn vị ngoài qua API-13 */
        post: operations["importPentestReport"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/findings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Phát hiện bảo mật */
        get: operations["listFindings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/findings/{findingId}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chuyển trạng thái một phát hiện */
        post: operations["changeFindingStatus"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/checklist/{rel}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Checklist go-live của một bản phát hành */
        get: operations["getChecklist"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/checklist/{rel}/{item}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Đánh dấu một mục checklist kèm bằng chứng */
        put: operations["saveChecklistItem"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/drills": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Biên bản diễn tập rollback */
        get: operations["listRollbackDrills"];
        put?: never;
        /** Ghi biên bản diễn tập rollback */
        post: operations["addRollbackDrill"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/evidence/{rel}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Gói bằng chứng đã lập của một bản phát hành */
        get: operations["getEvidencePack"];
        put?: never;
        /** Lập gói bằng chứng 9 thành phần */
        post: operations["buildEvidencePack"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/evidence/{rel}/file": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tải tệp nén của gói bằng chứng */
        get: operations["downloadEvidencePack"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/releases": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Bản phát hành */
        get: operations["listReleases"];
        put?: never;
        /** Tạo bản ghi REL cho một bản build */
        post: operations["createRelease"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s7/releases/{rel}/deployment": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Ghi kết quả triển khai sau khi cổng 7 Đã ký */
        post: operations["recordDeployment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/alerts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Cảnh báo và mục xử lý */
        get: operations["listAlerts"];
        put?: never;
        /** Khai báo một cảnh báo */
        post: operations["addAlert"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/alerts/{alertId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Sửa một cảnh báo, gắn mục OPS xử lý */
        put: operations["saveAlert"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/ops-check": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kiểm tra mục OPS: bước, bước quay lui, thông tin bí mật */
        get: operations["checkOpsDocs"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/ops-items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Mục OPS kèm bước, bước quay lui và trạng thái chạy thử (CR số 16) */
        get: operations["listOpsItems"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/trials": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Kết quả chạy thử runbook và mục đã lệch mã băm */
        get: operations["listTrialRuns"];
        put?: never;
        /** Ghi kết quả chạy thử một mục runbook */
        post: operations["addTrialRun"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/ug-items": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Mục UG kèm bước và ảnh (CR số 16) */
        get: operations["listUgItems"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/ug-coverage": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** SCR và ERR dành cho người dùng cuối chưa có mục UG */
        get: operations["getUgCoverage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/capture": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Chụp ảnh màn hình từ bản build cho hướng dẫn sử dụng */
        post: operations["captureGuideScreens"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/screenshots": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Thư viện ảnh của hướng dẫn sử dụng */
        get: operations["listGuideScreenshots"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/screenshots/file": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Tải về một ảnh của thư viện ảnh hướng dẫn sử dụng (PNG) để hiện trên màn hình */
        get: operations["downloadGuideScreenshot"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/release-notes/{rel}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Release notes của một REL */
        get: operations["getReleaseNotes"];
        put?: never;
        /** Chạy tác tử soạn release notes cho một REL */
        post: operations["composeReleaseNotes"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/updates/{rel}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Mục OPS, UG phải cập nhật theo REL mới */
        get: operations["listUpdateItems"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/projects/{projectId}/s8/updates/{rel}/{itemId}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /** Đánh dấu một mục đã cập nhật hoặc không cần cập nhật kèm lý do */
        put: operations["resolveUpdateItem"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /** Kết nối Claude */
        ClaudeConnection: {
            /**
             * @description Cách kết nối
             * @enum {string}
             */
            mode: "subscription" | "api_key";
            /** @description Tên mục trong kho bí mật Ràng buộc: Bắt buộc khi mode là api_key */
            secretRef?: string;
            /** @description 4 ký tự cuối của khóa API Ràng buộc: Đúng 4 ký tự */
            last4?: string;
            /** @description Danh sách mô hình được dùng Ràng buộc: Ít nhất 1 mô hình */
            models: string[];
            /** @description Bảng giá theo mô hình Ràng buộc: Chỉ dùng khi mode là api_key */
            prices?: components["schemas"]["ModelPrice"][];
            /** @description Đơn vị tiền Ràng buộc: 3 ký tự, mặc định USD */
            currency: string;
            /** @description Phiên bản Claude Code đọc được ở lần kiểm tra gần nhất */
            claudeCodeVersion?: string;
            lastTest?: components["schemas"]["ConnectionTestResult"];
        };
        /** Đơn giá mô hình */
        ModelPrice: {
            /** @description Mô hình Ràng buộc: Thuộc ClaudeConnection.models */
            model: string;
            /** @description Đơn giá cho 1.000.000 token vào Ràng buộc: Lớn hơn hoặc bằng 0; tối đa 4 chữ số thập phân */
            inputPerMTok: string;
            /** @description Đơn giá cho 1.000.000 token ra Ràng buộc: Lớn hơn hoặc bằng 0; tối đa 4 chữ số thập phân */
            outputPerMTok: string;
        };
        /** Kết quả kiểm tra kết nối */
        ConnectionTestResult: {
            /**
             * Format: date-time
             * @description Thời điểm kiểm tra
             */
            at: string;
            /**
             * @description Kết quả theo FR-AIC-02; giá trị cuối là kỹ thuật (ADR-006)
             * @enum {string}
             */
            outcome: "ok" | "auth_failed" | "quota_exceeded" | "unreachable" | "claude_code_missing";
        };
        /** Mục kiểm tra công cụ */
        DoctorCheck: {
            /** @description Tên mục kiểm tra (`node`, `git`, `claude_code`, `chromium`, `data_dir`, `secret_store`) */
            name: string;
            /** @description Phiên bản hoặc giá trị thấy được; không thấy thì không có */
            found?: string;
            /** @description Phiên bản cần */
            required?: string;
            /** @description Mục bắt buộc: không đạt thì bản cài đặt không chạy được */
            mandatory: boolean;
            /** @description Đạt hay không */
            ok: boolean;
            /** @description Lý do khi không đạt, hoặc ghi chú */
            detail?: string;
        };
        /** Dự án */
        Project: {
            /** @description Phiên bản lược đồ của `.sdlc` Ràng buộc: Bằng 1 */
            schemaVersion: number;
            /** @description Mã dự án Ràng buộc: 3..20 ký tự; `^[A-Z0-9-]+$`; duy nhất trong bản cài đặt */
            code: string;
            /** @description Tên Ràng buộc: 1..100 ký tự */
            name: string;
            /** @description Mô tả Ràng buộc: Tối đa 1.000 ký tự */
            description?: string;
            /**
             * @description Mức rủi ro Ràng buộc: Mặc định medium
             * @enum {string}
             */
            riskLevel: "low" | "medium" | "high";
            /** @description Tên gói miền Ràng buộc: Không sửa sau khi tạo */
            domainPack: string;
            /** @description Phiên bản gói miền */
            domainPackVersion: string;
            /**
             * @description Ngôn ngữ gốc Ràng buộc: Mặc định vi
             * @enum {string}
             */
            sourceLanguage: "vi" | "en";
            /** @description Nhánh chính mà hệ thống commit vào Ràng buộc: Nhánh đang chọn của repo lúc tạo dự án */
            mainBranch: string;
            /** @description Pha hiện tại, dùng cho BR-S3-24 Ràng buộc: 0..4 */
            currentPhase: number;
            /**
             * Format: date-time
             * @description Ngày tạo
             */
            createdAt: string;
            /** @description Cấu hình vai trò ký của từng cổng Ràng buộc: Đủ 8 phần tử */
            gates: components["schemas"]["GateConfig"][];
            /** @description Mô hình cho từng loại tác tử */
            agentModels?: components["schemas"]["AgentModelConfig"][];
            params: components["schemas"]["ProjectParams"];
            /** @description Mã các tài liệu Hết hiệu lực: bị thay thế hoặc dự án đóng (FR-DOC-04) */
            retiredDocs?: string[];
        };
        /** Cấu hình cổng */
        GateConfig: {
            /** @description Số cổng Ràng buộc: 1..8 */
            gate: number;
            /** @description Cổng có bắt buộc theo mức rủi ro không Ràng buộc: Trước Pha 4 luôn là true */
            required: boolean;
            /** @description Vai trò ký mà cổng yêu cầu Ràng buộc: Ít nhất 1 khi required là true */
            signRoles: string[];
        };
        /** Mô hình của tác tử */
        AgentModelConfig: {
            /** @description Giai đoạn Ràng buộc: 1..8 */
            stage: number;
            /** @description Loại tác tử Ràng buộc: Loại tác tử do gói giai đoạn đăng ký */
            agentType: string;
            /** @description Mô hình Ràng buộc: Thuộc ClaudeConnection.models, nếu không: ERR-AIC-04 khi chạy */
            model: string;
        };
        /** Tham số dự án */
        ProjectParams: {
            /** @description Số ngày tối đa của tuổi số liệu (BR-S1-05) Ràng buộc: 1..3650, mặc định 90 */
            maxDataAgeDays: number;
            /** @description Kích thước màn hình để chụp ảnh Ràng buộc: Ít nhất 1 */
            viewports: components["schemas"]["Viewport"][];
        };
        /** Người dùng */
        User: {
            /** @description Định danh Ràng buộc: `^[a-z0-9-]{3,40}$`; duy nhất */
            id: string;
            /** @description Tên hiển thị Ràng buộc: 1..100 ký tự */
            displayName: string;
            /** @description Địa chỉ thư dùng làm tác giả commit; không có thì dùng `<id>@localhost` (CR số 10) Ràng buộc: 3..254 ký tự, dạng `tên@miền` */
            email?: string;
            /**
             * @description Ngôn ngữ giao diện Ràng buộc: Mặc định vi
             * @enum {string}
             */
            uiLanguage: "vi" | "en";
        };
        /** Phân vai */
        RoleAssignment: {
            /** @description Người dùng */
            userId: string;
            /** @description Quyền hệ thống Ràng buộc: Ít nhất 1 */
            permissions: ("admin" | "author" | "signer" | "viewer")[];
            /** @description Vai trò ký Ràng buộc: Mỗi giá trị thuộc danh sách vai trò ký của dự án */
            signRoles?: string[];
        };
        /** Tài liệu */
        Document: {
            /** @description Mã tài liệu, chung cho hai bản ngôn ngữ Ràng buộc: `^[A-Z]{2,5}(-[A-Z0-9]+)*$`; duy nhất trong dự án */
            docId: string;
            /**
             * @description Loại
             * @enum {string}
             */
            type: "BRD" | "SRS" | "TSD" | "DDD" | "UIUX" | "TEST" | "RELEASE" | "OPS" | "UG";
            /** @description Giai đoạn Ràng buộc: 1..8 */
            stage: number;
            /**
             * @description Ngôn ngữ
             * @enum {string}
             */
            language: "vi" | "en";
            /** @description docId của bản gốc Ràng buộc: Chỉ có ở bản dịch */
            translationOf?: string;
            /** @description Mã băm mục gốc tại lần dịch gần nhất (ADR-019) Ràng buộc: Chỉ có ở bản dịch; khóa là định danh mục */
            sourceHashes?: Record<string, never>;
            /** @description Phiên bản M.n Ràng buộc: `^[0-9]+\.[0-9]+$` */
            version: string;
            /** @description Tiêu đề Ràng buộc: 1..200 ký tự */
            title: string;
            /** @description docId của tài liệu cha */
            parent?: string;
            /**
             * @description Trạng thái Ràng buộc: Tính theo mục 4.2 của DDD-00
             * @enum {string}
             */
            status: "draft" | "awaiting_sign" | "signed" | "needs_update" | "retired";
            /** @description Commit gần nhất chạm tới tệp nguồn của tài liệu Ràng buộc: Giá trị tính */
            contentCommit: string;
        };
        /** Mục của tài liệu */
        Section: {
            /** @description Định danh mục Ràng buộc: Đường dẫn tiêu đề đã chuẩn hóa (ví dụ `3/uc-1.1.-tao-du-an`), kể cả với mục có chỉ thị `sdlc:item`; mã của mục nằm ở `Declaration` (yêu cầu thay đổi số 12) */
            id: string;
            /** @description Tiêu đề */
            title: string;
            /** @description Cấp tiêu đề Ràng buộc: 1..6 */
            level: number;
            /** @description Dòng đầu trong tệp nguồn */
            lineStart: number;
            /** @description Dòng cuối */
            lineEnd: number;
            /** @description Mã băm nội dung Ràng buộc: SHA-256 của nội dung mục đã chuẩn hóa khoảng trắng */
            hash: string;
            /** @description Mục "chưa cập nhật" (FR-PUB-07) Ràng buộc: Chỉ có ở bản dịch */
            translationStale?: boolean;
        };
        /** Mã định danh */
        CodeEntry: {
            /** @description Mã Ràng buộc: Duy nhất trong dự án theo từng ngôn ngữ */
            code: string;
            /** @description Loại mã Ràng buộc: Tiền tố loại mã: BO, BRQ, FR, BR, NFR, UC, SCR, API, EVT, ERR, CHK, CMP, ADR, TSK, TC, DEF, REL, OPS, UG, CR */
            type: string;
            /** @description Tài liệu khai báo */
            docId: string;
            /**
             * @description Ngôn ngữ của bản khai báo
             * @enum {string}
             */
            language: "vi" | "en";
            /** @description Mục khai báo */
            sectionId: string;
            /** @description Dòng khai báo */
            line: number;
            /**
             * @description Hiệu lực
             * @enum {string}
             */
            status: "active" | "not_applicable";
            /** @description Lý do không áp dụng Ràng buộc: Bắt buộc khi status là not_applicable */
            reason?: string;
            /** @description Pha Ràng buộc: 0..4; đọc từ cột "Pha" của dòng khai báo */
            phase?: number;
        };
        /** Vi phạm */
        Violation: {
            /**
             * @description Loại vi phạm Ràng buộc: 4 giá trị đầu theo FR-TRC-02; rule dùng cho CHK
             * @enum {string}
             */
            kind: "bad_format" | "duplicate" | "dangling" | "orphan" | "rule";
            /** @description Mã kiểm tra Ràng buộc: Mã CHK khi sinh từ một CHK */
            check?: string;
            /** @description Mã liên quan */
            code?: string;
            /** @description Tài liệu */
            docId?: string;
            /** @description Mục */
            sectionId?: string;
            /** @description Dòng trong tệp nguồn */
            line?: number;
            /** @description Mô tả theo cột "Nội dung một vi phạm" của CHK */
            message: string;
        };
        /** Tỷ lệ phủ của một cặp tầng */
        CoverageRow: {
            /** @description Tầng trên */
            upper: string;
            /** @description Tầng dưới */
            lower: string;
            /** @description B của BR-COR-21 Ràng buộc: Số mã còn hiệu lực ở tầng trên (B) */
            total: number;
            /** @description A của BR-COR-21 Ràng buộc: Nhỏ hơn hoặc bằng total (A) */
            covered: number;
            /** @description Tỷ lệ phủ Ràng buộc: Cắt bỏ tới 1 chữ số thập phân; trống khi total bằng 0 */
            percent?: string;
        };
        /** Kết quả kiểm tra truy vết */
        TraceReport: {
            /** @description Commit được kiểm */
            commit: string;
            /** @description Danh sách vi phạm */
            violations: components["schemas"]["Violation"][];
            /** @description Tỷ lệ phủ từng cặp tầng */
            coverage: components["schemas"]["CoverageRow"][];
        };
        /** Lần nộp */
        Submission: {
            /** @description Cổng Ràng buộc: 1..8 */
            gate: number;
            /** @description Số thứ tự Ràng buộc: Tăng dần theo cổng, bắt đầu từ 1 */
            seq: number;
            /** @description Commit được kiểm */
            commit: string;
            /** @description Người nộp */
            submittedBy: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            submittedAt: string;
            /** @description Tài liệu được nộp Ràng buộc: Ít nhất 1, trừ cổng 5 (giai đoạn không có tài liệu) */
            documents: components["schemas"]["SubmittedDoc"][];
            /**
             * @description Kết quả tổng Ràng buộc: fail khi có CHK loại Chặn không đạt
             * @enum {string}
             */
            result: "pass" | "fail";
            /** @description Kết quả từng CHK */
            checks: components["schemas"]["CheckResult"][];
            /** @description Các CR Đã duyệt mà lần nộp này thực hiện */
            crCodes?: string[];
            /** @description Bản ghi trả lại của lần nộp này (FR-GAT-08) Ràng buộc: Chỉ có khi người ký đã trả lại; giá trị tính, không lưu trong tệp lần nộp */
            returned?: components["schemas"]["ReturnRecord"];
        };
        /** Tài liệu trong lần nộp */
        SubmittedDoc: {
            /** @description Tài liệu */
            docId: string;
            /** @description Phiên bản được nộp */
            version: string;
            /** @description Phiên bản Đã ký trước đó */
            previousVersion?: string;
        };
        /** Kết quả CHK */
        CheckResult: {
            /** @description Mã CHK Ràng buộc: `^CHK-[A-Z0-9]+-[0-9]{2}$` hoặc mã CHK của gói miền */
            check: string;
            /**
             * @description Loại
             * @enum {string}
             */
            kind: "block" | "flag" | "stat";
            /**
             * @description Kết quả
             * @enum {string}
             */
            outcome: "pass" | "fail" | "stat";
            /** @description Giá trị thống kê Ràng buộc: Chỉ với loại stat */
            value?: string;
            /** @description Danh sách vi phạm Ràng buộc: Rỗng khi pass */
            violations: components["schemas"]["Violation"][];
        };
        /** Kết quả review của lần nộp */
        Review: {
            /** @description Lần chạy tác tử review */
            runId: string;
            /** @description Điểm gắn cờ Ràng buộc: Có thể rỗng */
            flags: components["schemas"]["Flag"][];
        };
        /** Điểm gắn cờ */
        Flag: {
            /** @description Số thứ tự Ràng buộc: Tăng dần trong lần nộp */
            id: number;
            /** @description CHK liên quan Ràng buộc: Mã một CHK loại Gắn cờ */
            check: string;
            /** @description Tài liệu */
            docId: string;
            /** @description Mục */
            sectionId?: string;
            /** @description Dòng */
            line?: number;
            /** @description Nội dung Ràng buộc: 1..2.000 ký tự */
            content: string;
            /**
             * @description Cách xử lý Ràng buộc: Bắt buộc trước khi duyệt
             * @enum {string}
             */
            resolution?: "fixed" | "accepted" | "not_applicable";
            /** @description Người xử lý */
            resolvedBy?: string;
        };
        /** Hồ sơ ký */
        Signoff: {
            /** @description Cổng Ràng buộc: 1..8 */
            gate: number;
            /** @description Lần nộp */
            submissionSeq: number;
            /** @description Người ký */
            signer: string;
            /** @description Vai trò ký Ràng buộc: Đúng một vai trò ký (BR-COR-26) */
            signRole: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            signedAt: string;
            /** @description Mã commit của tài liệu Ràng buộc: Bằng Submission.commit */
            commit: string;
            /** @description Tài liệu và phiên bản */
            documents: components["schemas"]["SubmittedDoc"][];
            /** @description Kết quả từng CHK tại lần nộp */
            checks: components["schemas"]["CheckResult"][];
            /** @description Điểm gắn cờ và cách xử lý Ràng buộc: Mọi phần tử có resolution */
            flags: components["schemas"]["Flag"][];
            /** @description Cờ "người soạn và người ký là một" (FR-GAT-12) */
            authorIsSigner: boolean;
            /** @description Ghi chú của người ký Ràng buộc: Tối đa 2.000 ký tự */
            note?: string;
        };
        /** Hồ sơ ký kèm hiệu lực */
        SignoffView: components["schemas"]["Signoff"] & {
            /**
             * @description Hiệu lực tính trên đầu nhánh (mục 4.4 của DDD-00; FR-GAT-14, FR-GAT-16)
             * @enum {string}
             */
            validity: "valid" | "invalid" | "superseded";
        };
        /** Bản ghi trả lại */
        ReturnRecord: {
            /** @description Cổng */
            gate: number;
            /** @description Lần nộp */
            submissionSeq: number;
            /** @description Người trả lại */
            by: string;
            /** @description Vai trò ký */
            signRole: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
            /** @description Lý do Ràng buộc: 10..2.000 ký tự */
            reason: string;
        };
        /** Trạng thái cổng */
        GateState: {
            /** @description Cổng Ràng buộc: 1..8 */
            gate: number;
            /**
             * @description Trạng thái Ràng buộc: Tính theo mục 4.3 của DDD-00
             * @enum {string}
             */
            status: "not_open" | "drafting" | "check_failed" | "awaiting_sign" | "signed" | "reopened";
            /** @description Lần nộp gần nhất */
            lastSubmission?: number;
            /** @description Vai trò ký còn thiếu */
            missingSignRoles?: string[];
            /** @description Mã các CR làm cổng mở lại */
            reopenedBy?: string[];
            /**
             * @description Phần của giai đoạn đang mở Ràng buộc: Cổng 6 có hai phần mở riêng (BR-COR-25)
             * @enum {string}
             */
            part: "whole" | "design" | "execution";
        };
        /** Yêu cầu thay đổi */
        Cr: {
            /** @description Mã CR Ràng buộc: `^CR-[0-9]{2,}$` */
            code: string;
            /** @description Tiêu đề Ràng buộc: 1..150 ký tự */
            title: string;
            /** @description Mô tả thay đổi Ràng buộc: 10..5.000 ký tự */
            description: string;
            /** @description Mã bị thay đổi Ràng buộc: Ít nhất 1; mã tồn tại và còn hiệu lực */
            changedCodes: string[];
            /** @description Người tạo */
            createdBy: string;
            /**
             * Format: date-time
             * @description Thời điểm tạo
             */
            createdAt: string;
            /** @description Danh sách tác động */
            impact: components["schemas"]["ImpactLine"][];
            /** @description Danh sách do hệ thống lập trước khi người dùng sửa tay (BR-COR-24) Ràng buộc: Không sửa sau khi tạo */
            systemImpact: components["schemas"]["ImpactLine"][];
            decision?: components["schemas"]["CrDecision"];
            /**
             * @description Trạng thái Ràng buộc: Giá trị tính
             * @enum {string}
             */
            status: "new" | "approved" | "in_progress" | "closed" | "rejected";
        };
        /** Dòng tác động */
        ImpactLine: {
            /** @description Giai đoạn Ràng buộc: 1..8 */
            stage: number;
            /** @description Tài liệu */
            docId: string;
            /** @description Mục */
            sectionId?: string;
            /** @description Mã */
            code?: string;
            /** @description Cổng Ràng buộc: 1..8 */
            gate: number;
            /**
             * @description Nguồn
             * @enum {string}
             */
            source: "system" | "manual_add" | "manual_remove";
            /** @description Lý do sửa tay Ràng buộc: 5..500 ký tự; bắt buộc khi source khác system */
            reason?: string;
        };
        /** Quyết định CR */
        CrDecision: {
            /** @description Người duyệt */
            by: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
            /** @description Duyệt hay từ chối */
            approved: boolean;
            /** @description Lý do từ chối Ràng buộc: 10..2.000 ký tự; bắt buộc khi từ chối */
            reason?: string;
            /** @description Các cổng chuyển sang Mở lại */
            reopenedGates?: number[];
        };
        /** Lần chạy tác tử */
        AgentRun: {
            /** @description Mã lần chạy Ràng buộc: `^R[0-9]{8}-[0-9]{6}-[a-z0-9]{4}$` */
            runId: string;
            /** @description Giai đoạn Ràng buộc: 1..8 */
            stage: number;
            /** @description Loại tác tử Ràng buộc: compose, review, translate hoặc loại riêng của gói giai đoạn */
            agentType: string;
            /** @description Mô hình */
            model: string;
            /**
             * @description Cách kết nối
             * @enum {string}
             */
            connectionMode: "subscription" | "api_key";
            /** @description Người chạy */
            startedBy: string;
            /**
             * Format: date-time
             * @description Bắt đầu
             */
            startedAt: string;
            /**
             * Format: date-time
             * @description Kết thúc
             */
            endedAt?: string;
            /** @description Token vào */
            inputTokens?: number;
            /** @description Token ra */
            outputTokens?: number;
            /** @description Chi phí Ràng buộc: Chỉ với api_key và mô hình có đơn giá (BR-COR-22) */
            cost?: string;
            /**
             * @description Ghi chú chi phí
             * @enum {string}
             */
            costNote?: "priced" | "no_price" | "subscription";
            /**
             * @description Kết quả
             * @enum {string}
             */
            outcome: "running" | "completed" | "stopped" | "error";
            /** @description Mã ERR khi lỗi */
            errorCode?: string;
            /** @description Tài liệu, mục, CMP hoặc TSK mà lần chạy nhắm tới */
            target?: string;
            /** @description Các đơn vị đã xử lý */
            units: components["schemas"]["RunUnit"][];
        };
        /** Đơn vị của lần chạy */
        RunUnit: {
            /** @description Tên đơn vị: mục, CMP, tài liệu */
            name: string;
            /**
             * @description Được commit hay bị loại
             * @enum {string}
             */
            status: "committed" | "rejected";
            /** @description Commit trên nhánh chính Ràng buộc: Có khi committed */
            commit?: string;
            /** @description Tệp đã ghi */
            files: string[];
            /** @description Mã ERR khi bị loại */
            rejectReason?: string;
            /** @description Chi tiết khi bị loại (tệp, lý do), để người dùng biết sửa ở đâu */
            rejectDetail?: string;
            /** @description Mã ERR khi một phần thay đổi bị loại Ràng buộc: Có khi committed mà phần ngoài phạm vi đã bị loại (ERR-S2-03, ERR-S4-05) */
            warning?: string;
            /** @description Phần bị loại (mục, tệp) */
            warningDetail?: string;
        };
        /** Sự kiện tiến độ */
        RunEvent: {
            /** @description Lần chạy */
            runId: string;
            /** @description Số thứ tự Ràng buộc: Tăng dần */
            seq: number;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
            /**
             * @description Loại Ràng buộc: stalled khi 10 phút không có diễn biến
             * @enum {string}
             */
            kind: "step" | "file_written" | "unit_committed" | "unit_rejected" | "usage" | "stalled" | "ended";
            /** @description Mô tả bước hiện tại */
            message?: string;
        };
        /** Bản ghi lưu vết */
        AuditRecord: {
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
            /** @description Người thao tác */
            userId: string;
            /**
             * @description Thao tác Ràng buộc: Danh sách của NFR-15; task_review theo mục 5.8 của DDD-05
             * @enum {string}
             */
            action: "sign" | "return" | "cr_approve" | "cr_reject" | "project_config" | "roles" | "connection" | "task_review";
            /** @description Đối tượng: cổng, CR, trường cấu hình */
            target: string;
            /**
             * @description Kết quả: thực hiện xong hoặc bị từ chối quyền
             * @enum {string}
             */
            result: "ok" | "denied";
            /** @description Commit đầu nhánh trước thao tác */
            baseCommit?: string;
            /** @description Giá trị cũ Ràng buộc: Bí mật thay bằng 4 ký tự cuối */
            oldValue?: string;
            /** @description Giá trị mới Ràng buộc: Bí mật thay bằng 4 ký tự cuối */
            newValue?: string;
        };
        /** Bản xuất */
        ExportFile: {
            /** @description Mã bản xuất */
            id: string;
            /** @description Tài liệu Ràng buộc: Trống với ma trận truy vết */
            docId?: string;
            /**
             * @description Ngôn ngữ
             * @enum {string}
             */
            language: "vi" | "en";
            /**
             * @description Định dạng
             * @enum {string}
             */
            format: "docx" | "xlsx" | "html" | "zip";
            /** @description Commit nguồn */
            commit: string;
            /** @description Phiên bản tài liệu */
            version?: string;
            /** @description Có nhãn "Bản nháp" Ràng buộc: true khi tài liệu chưa ở Đã ký */
            draft: boolean;
            /** @description Tên tệp */
            fileName: string;
        };
        /** Gói miền */
        DomainPackInfo: {
            /** @description Tên gói */
            name: string;
            /** @description Phiên bản */
            version: string;
            /** @description Loại tài liệu có template */
            documentTypes: string[];
            /** @description Định dạng xuất có template */
            formats: string[];
            /** @description Số thuật ngữ */
            glossaryCount: number;
            /** @description Số từ mơ hồ */
            vagueWordCount: number;
            /** @description Mã CHK bổ sung */
            extraChecks: string[];
            /** @description Tên hiển thị theo ngôn ngữ (yêu cầu thay đổi số 13, SCR-21) */
            title?: {
                vi?: string;
                en?: string;
            };
            /** @description Ngôn ngữ của template (yêu cầu thay đổi số 13, SCR-21) */
            languages?: ("vi" | "en")[];
            /** @description Thư mục gói, tương đối với bản cài đặt, ví dụ packs/default (yêu cầu thay đổi số 13, SCR-21) */
            source?: string;
            /** @description Template tài liệu của gói (yêu cầu thay đổi số 13, SCR-21) */
            templates?: {
                id: string;
                type: string;
                language: string;
            }[];
            /** @description Danh mục từ mơ hồ kèm gợi ý viết lại (yêu cầu thay đổi số 13, SCR-21) */
            vagueWords?: {
                language: string;
                word: string;
                hint?: string;
            }[];
        };
        /** Thuật ngữ */
        GlossaryTerm: {
            /** @description Thuật ngữ tiếng Việt */
            vi: string;
            /** @description Thuật ngữ tiếng Anh */
            en: string;
            /** @description Từ đồng nghĩa không dùng (CHK-COR-10) */
            avoid?: string[];
        };
        /** Lần chạy bộ đề */
        EvalRun: {
            /** @description Mã lần chạy */
            runId: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
            /** @description Phiên bản bộ đề */
            suiteVersion: string;
            /** @description Phiên bản SDLC Studio chạy bộ đề (FR-EVL-03; yêu cầu thay đổi số 12) */
            appVersion: string;
            /** @description Phiên bản skill Ràng buộc: Khóa là tên skill */
            skillVersions: Record<string, never>;
            /** @description Mô hình Ràng buộc: Trống khi chỉ chạy phần tất định */
            model?: string;
            /** @description Kết quả theo giai đoạn */
            stages: components["schemas"]["EvalStageResult"][];
        };
        /** Kết quả bộ đề của một giai đoạn */
        EvalStageResult: {
            /** @description Giai đoạn Ràng buộc: 0..8; 0 là lõi */
            stage: number;
            /** @description Số lỗi cài sẵn */
            seededTotal: number;
            /** @description Số lỗi được phát hiện */
            seededFound: number;
            /** @description Tỷ lệ phát hiện Ràng buộc: Cắt bỏ tới 1 chữ số thập phân */
            detectionPercent?: string;
            /** @description Số dòng tác động trong đáp án Ràng buộc: F của BR-COR-24 */
            impactExpected?: number;
            /** @description Số dòng trùng đáp án Ràng buộc: E của BR-COR-24 */
            impactMatched?: number;
            /** @description Tỷ lệ theo BR-COR-24 */
            impactPercent?: string;
            /** @description Số dòng thừa */
            extraLines?: number;
            /** @description Ghi chú, ví dụ giai đoạn chưa chấm được theo cổng hoặc cổng tác động khác đáp án */
            note?: string;
        };
        /** Kích thước màn hình */
        Viewport: {
            /** @description Tên Ràng buộc: Duy nhất */
            name: string;
            /** @description Chiều rộng, điểm ảnh Ràng buộc: 320..3840 */
            width: number;
            /** @description Chiều cao, điểm ảnh Ràng buộc: 320..3840 */
            height: number;
        };
        /** Dòng danh sách dự án */
        ProjectSummary: {
            /** @description Mã */
            code: string;
            /** @description Tên */
            name: string;
            /** @description Giai đoạn đang làm Ràng buộc: Giai đoạn có số nhỏ nhất mà cổng chưa Đã ký */
            activeStage: number;
            /** @description Trạng thái cổng của giai đoạn đó Ràng buộc: Như GateState.status */
            gateStatus: string;
        };
        /** Tổng quan dự án */
        ProjectOverview: {
            project: components["schemas"]["Project"];
            /** @description Trạng thái 8 cổng Ràng buộc: 8 phần tử */
            gates: components["schemas"]["GateState"][];
            /** @description Tỷ lệ truy vết từng cặp tầng */
            coverage: components["schemas"]["CoverageRow"][];
            /** @description Số CR ở Mới */
            crNew: number;
            /** @description Số CR ở Đã duyệt */
            crApproved: number;
            /** @description Số CR ở Đang thực hiện */
            crInProgress: number;
        };
        /** Không gian làm việc của giai đoạn */
        StageWorkspace: {
            /** @description Giai đoạn */
            stage: number;
            gate: components["schemas"]["GateState"];
            /** @description Tài liệu Đã ký làm đầu vào */
            inputs: components["schemas"]["Document"][];
            /** @description Tài liệu của giai đoạn */
            documents: components["schemas"]["Document"][];
            /** @description Loại tác tử chạy được */
            agentTypes: string[];
            activeRun?: components["schemas"]["AgentRun"];
        };
        /** Tài liệu để hiển thị */
        DocumentView: {
            document: components["schemas"]["Document"];
            /** @description Mục lục */
            sections: components["schemas"]["Section"][];
            /** @description Dấu phiên bản để phát hiện ERR-DOC-02 Ràng buộc: Mã băm của tệp tại lúc đọc; gửi lại khi lưu */
            blob: string;
            /** @description Số vi phạm truy vết theo loại Ràng buộc: Khóa là Violation.kind */
            violationCounts: Record<string, never>;
            /** @description Số của các điểm mở trong tài liệu */
            openItems: number[];
            /** @description Nội dung Markdown để giao diện dựng và soạn mục (yêu cầu thay đổi số 12) Ràng buộc: Nguyên văn tệp nguồn tại lúc đọc, kể cả phần đầu YAML; dòng đếm từ 1 như Section.lineStart */
            source: string;
        };
        /** Mã và các mã nối với nó */
        CodeNeighbors: {
            entry: components["schemas"]["CodeEntry"];
            /** @description Mã ở tầng trên */
            upper: components["schemas"]["CodeEntry"][];
            /** @description Mã ở tầng dưới */
            lower: components["schemas"]["CodeEntry"][];
        };
        /** Phiếu ý tưởng */
        IdeaBrief: {
            /** @description Vấn đề Ràng buộc: 10..5.000 ký tự */
            problem: string;
            /** @description Người dùng dự kiến Ràng buộc: 10..5.000 ký tự */
            users: string;
            /** @description Kết quả mong muốn Ràng buộc: 10..5.000 ký tự */
            outcome: string;
            /** @description Ràng buộc đã biết Ràng buộc: 10..5.000 ký tự */
            constraints: string;
            /** @description Tài liệu tham khảo, lưu ở `docs/BRD/_data/attachments/` Ràng buộc: Mỗi tệp tối đa 20 MB; định dạng pdf, docx, md, txt, png, jpg */
            attachments?: string[];
        };
        /** Câu hỏi làm rõ */
        ClarifyQuestion: {
            /** @description Số thứ tự Ràng buộc: Tăng dần */
            id: number;
            /** @description Nội dung câu hỏi */
            content: string;
            /**
             * @description Trạng thái
             * @enum {string}
             */
            status: "unanswered" | "answered" | "undecided";
            /** @description Câu trả lời Ràng buộc: Bắt buộc khi answered */
            answer?: string;
            /** @description Số điểm mở liên quan Ràng buộc: Có khi undecided */
            openItem?: number;
        };
        /** Nguồn */
        Source: {
            /** @description Số thứ tự Ràng buộc: Duy nhất trong báo cáo, không tái sử dụng */
            no: number;
            /**
             * @description Loại
             * @enum {string}
             */
            kind: "url" | "upload" | "owner";
            /** @description Đường dẫn hoặc tên tài liệu Ràng buộc: Với url: bắt đầu bằng http hoặc https */
            ref: string;
            /**
             * @description Trạng thái Ràng buộc: Mặc định used
             * @enum {string}
             */
            status: "used" | "unused";
        };
        /** Kết quả kiểm tra đường dẫn */
        LinkCheck: {
            /** @description Nguồn */
            sourceNo: number;
            /**
             * Format: date-time
             * @description Thời điểm kiểm tra
             */
            checkedAt: string;
            /** @description Mã phản hồi cuối cùng Ràng buộc: Trống khi quá thời gian chờ */
            finalStatus?: number;
            /** @description Đạt hay không Ràng buộc: true khi finalStatus từ 200 đến 299 */
            passed: boolean;
        };
        /** Số liệu */
        DataPoint: {
            /** @description Số thứ tự Ràng buộc: Duy nhất */
            id: number;
            /** @description Giá trị */
            value: string;
            /** @description Đơn vị */
            unit?: string;
            /** @description Nguồn Ràng buộc: Nguồn tồn tại */
            sourceNo: number;
            /**
             * Format: date
             * @description Ngày lấy số liệu Ràng buộc: Không sau ngày hiện tại
             */
            retrievedOn: string;
            /** @description Đoạn trích của nguồn có chứa số liệu Ràng buộc: 1..500 ký tự */
            excerpt: string;
            /** @description Trạng thái "cần sửa" Ràng buộc: true khi nguồn chuyển sang unused */
            needsFix: boolean;
        };
        /** Nhận định */
        Claim: {
            /** @description Số thứ tự Ràng buộc: Duy nhất */
            id: number;
            /** @description Nội dung */
            content: string;
            /**
             * @description Suy từ nguồn hoặc chưa kiểm chứng
             * @enum {string}
             */
            kind: "derived" | "unverified";
            /** @description Các nguồn căn cứ Ràng buộc: Ít nhất 1 khi kind là derived */
            sourceNos?: number[];
            /** @description Trạng thái "cần sửa" */
            needsFix: boolean;
        };
        /** Điểm mở */
        OpenItem: {
            /** @description Số Ràng buộc: Không tái sử dụng */
            no: number;
            /** @description Nội dung */
            content: string;
            /** @description Phương án Ràng buộc: Ít nhất 2 */
            options: string[];
            /** @description Khuyến nghị */
            recommendation?: string;
            /**
             * @description Mức chặn
             * @enum {string}
             */
            blocking: "blocks_srs" | "before_milestone" | "none";
            /** @description Phương án được chọn */
            decision?: string;
            /**
             * Format: date
             * @description Ngày quyết định
             */
            decidedOn?: string;
            /** @description Quyết định trước đó */
            history?: string[];
        };
        /** Dòng đánh giá BRD */
        BrdReviewLine: {
            /** @description Số thứ tự */
            id: number;
            /**
             * @description Loại
             * @enum {string}
             */
            kind: "missing_info" | "conflict" | "question";
            /** @description BRQ liên quan Ràng buộc: Ít nhất 1 BRQ */
            brqCodes: string[];
            /** @description Nội dung */
            content: string;
            /**
             * @description Trạng thái
             * @enum {string}
             */
            status: "new" | "answered" | "open_item" | "cr";
            /** @description Câu trả lời */
            answer?: string;
            /** @description CR liên quan Ràng buộc: Có khi status là cr */
            crCode?: string;
        };
        /** Chức năng */
        FunctionItem: {
            /** @description Số thứ tự Ràng buộc: Duy nhất */
            no: number;
            /** @description Tên Ràng buộc: 1..150 ký tự */
            name: string;
            /** @description Pha Ràng buộc: Thuộc bảng phạm vi theo pha */
            phase: number;
            /** @description Ghi chú */
            note?: string;
        };
        /** Duyệt danh sách chức năng */
        FunctionListApproval: {
            /** @description Người duyệt */
            approvedBy: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            approvedAt: string;
            /** @description Dấu nội dung đã duyệt Ràng buộc: Mã băm của `functions.yaml` lúc duyệt; khác thì coi là chưa duyệt */
            listHash: string;
        };
        /** Ví dụ số */
        NumericExample: {
            /** @description Quy tắc Ràng buộc: BR tồn tại */
            br: string;
            /** @description Biểu thức Ràng buộc: Chỉ gồm số, tên biến, + - * / và ngoặc */
            expression: string;
            /** @description Giá trị biến Ràng buộc: Mỗi biến một số thập phân */
            variables: {
                [key: string]: number | string;
            };
            /**
             * @description Quy tắc làm tròn
             * @enum {string}
             */
            rounding: "truncate" | "half_up" | "none";
            /** @description Số chữ số thập phân Ràng buộc: 0..6 */
            decimals: number;
            /** @description Kết quả khai báo */
            result: string;
        };
        /** Kết quả tính lại ví dụ số */
        ExampleResult: {
            /** @description Mã BR của ví dụ */
            br: string;
            /** @description Tài liệu chứa khối sdlc-example; vắng khi ví dụ ở examples.yaml */
            docId?: string;
            /** @description Dòng của khối */
            line?: number;
            example?: components["schemas"]["NumericExample"];
            /** @description Kết quả tính lại sau khi làm tròn; vắng khi không tính được */
            computed?: string;
            /** @description Kết quả tính lại bằng kết quả khai báo (chênh lệch 0) */
            matches: boolean;
            /** @description Lý do không tính được (biến thiếu, chia cho 0), hoặc ERR-S2-02 khi ví dụ thiếu phần */
            problem?: string;
            /** @description Phần còn thiếu của ví dụ (ERR-S2-02) */
            missing?: string[];
        };
        /** Vị trí từ mơ hồ */
        VagueWordHit: {
            /** @description Từ Ràng buộc: Thuộc danh mục của gói miền */
            word: string;
            /** @description Tài liệu */
            docId: string;
            /** @description Mã yêu cầu Ràng buộc: FR, BR hoặc NFR chứa từ */
            code?: string;
            /** @description Dòng */
            line: number;
            /** @description Gợi ý viết lại */
            suggestion?: string;
        };
        /** Ràng buộc kỹ thuật */
        TechConstraint: {
            /**
             * @description Loại Ràng buộc: Mặc định must_use
             * @enum {string}
             */
            kind: "must_use" | "must_not_use" | "available";
            /** @description Tên công nghệ hoặc hạ tầng Ràng buộc: 1..100 ký tự; không cùng lúc must_use và must_not_use (ERR-S3-02) */
            name: string;
            /** @description Phiên bản Ràng buộc: Tối đa 50 ký tự */
            version?: string;
            /** @description Ghi chú Ràng buộc: Tối đa 500 ký tự */
            note?: string;
        };
        /** Phương án kiến trúc */
        ArchOption: {
            /** @description Quyết định mà phương án thuộc về */
            decisionKey: string;
            /** @description Tên */
            name: string;
            /** @description Mô tả */
            description: string;
            /** @description Ưu điểm */
            pros: string;
            /** @description Nhược điểm */
            cons: string;
            /** @description Mức đáp ứng từng NFR Ràng buộc: Đủ mọi NFR của pha hiện tại mới chọn được (ERR-S3-04) */
            ratings: components["schemas"]["NfrRating"][];
            /** @description Được chọn Ràng buộc: Mỗi decisionKey tối đa 1 phương án chosen */
            chosen: boolean;
            /** @description Mã phương án trong đường dẫn Ràng buộc: Dạng <khóa quyết định>.<số thứ tự từ 1>; có ở `listArchOptions` */
            id?: string;
            /** @description Tiêu đề của quyết định Ràng buộc: Có ở `listArchOptions` khi quyết định có tiêu đề */
            decisionTitle?: string;
        };
        /** Mức đáp ứng NFR */
        NfrRating: {
            /** @description NFR */
            nfr: string;
            /**
             * @description Mức đáp ứng (BR-S3-23)
             * @enum {string}
             */
            level: "meets" | "partial" | "fails";
            /** @description Lý do Ràng buộc: 1..500 ký tự */
            reason: string;
        };
        /** Khác biệt API giữa SRS và DDD */
        ApiDiff: {
            /** @description Mã API của SRS */
            api: string;
            /** @description Thao tác trong DDD */
            operation?: string;
            /**
             * @description Đối tượng khác biệt
             * @enum {string}
             */
            subject: "field" | "error" | "operation";
            /** @description Tên trường hoặc mã lỗi */
            name: string;
            /**
             * @description Thuộc tính khác
             * @enum {string}
             */
            attribute: "missing_in_ddd" | "extra_in_ddd" | "type" | "required";
            /** @description Giá trị ở SRS */
            srsValue?: string;
            /** @description Giá trị ở DDD */
            dddValue?: string;
        };
        /** Thống kê bảng gán */
        AssignmentStats: {
            /** @description FR, NFR chưa gán CMP trong pha hiện tại */
            unassignedRequirements: string[];
            /** @description CMP chưa có yêu cầu và không phải hạ tầng có ADR */
            emptyComponents: string[];
        };
        /** Bộ quy chuẩn giao diện */
        DesignTokens: {
            /** @description Màu: tên và giá trị Ràng buộc: Tên duy nhất */
            colors: Record<string, never>;
            /** @description Kiểu chữ: phông, cỡ, độ đậm Ràng buộc: Tên duy nhất */
            typography: Record<string, never>;
            /** @description Khoảng cách Ràng buộc: Tên duy nhất */
            spacing: Record<string, never>;
            /** @description Thành phần dùng lại */
            components: string[];
        };
        /** Duyệt bộ quy chuẩn */
        TokensApproval: {
            /** @description Người duyệt Ràng buộc: Giữ vai trò ký Trưởng thiết kế */
            approvedBy: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            approvedAt: string;
            /** @description Dấu nội dung đã duyệt Ràng buộc: Khác mã băm hiện tại của `tokens.json` thì về chờ duyệt */
            tokensHash: string;
        };
        /** Luồng màn hình */
        ScreenFlow: {
            /** @description Mã UC Ràng buộc: UC tồn tại */
            uc: string;
            /** @description Tên UC */
            name?: string;
            /** @description Các nút Ràng buộc: Mỗi nút là một SCR tồn tại */
            nodes: string[];
            /** @description Các cạnh */
            edges: components["schemas"]["FlowEdge"][];
        };
        /** Cạnh của luồng màn hình */
        FlowEdge: {
            /** @description Nút đi Ràng buộc: Thuộc nodes */
            from: string;
            /** @description Nút đến Ràng buộc: Thuộc nodes */
            to: string;
            /** @description Thao tác chuyển màn hình */
            action: string;
        };
        /** Thiết kế màn hình */
        ScreenDesign: {
            /** @description Mã SCR */
            scr: string;
            /** @description Trạng thái Ràng buộc: default, loading, empty, error hoặc role:<quyền>; mỗi cặp (scr, state) tối đa 1 */
            state: string;
            /** @description Tệp thiết kế trong prototype Ràng buộc: Tệp HTML có thuộc tính `data-scr` bằng mã SCR */
            file: string;
            /** @description Tập trường hiển thị */
            fields: string[];
            /** @description Đánh dấu "không tải dữ liệu" Ràng buộc: Mặc định false */
            noDataLoad: boolean;
            /** @description Lý do Ràng buộc: Bắt buộc khi noDataLoad là true */
            noDataLoadReason?: string;
        };
        /** Ảnh chụp */
        Screenshot: {
            /** @description Mã SCR */
            scr: string;
            /** @description Trạng thái Ràng buộc: Giai đoạn 4 */
            state?: string;
            /** @description Kích thước */
            viewport: string;
            /** @description Mã commit Ràng buộc: Giai đoạn 4: commit của prototype */
            commit?: string;
            /** @description Mã bản build Ràng buộc: Giai đoạn 8 */
            build?: string;
            /**
             * @description Ngôn ngữ giao diện Ràng buộc: Giai đoạn 8
             * @enum {string}
             */
            uiLanguage?: "vi" | "en";
            /** @description Mục UG Ràng buộc: Giai đoạn 8 */
            ug?: string;
            /** @description Bước của mục UG Ràng buộc: Giai đoạn 8 */
            step?: number;
            /** @description Tệp ảnh Ràng buộc: PNG */
            file: string;
            /** @description Vùng đánh dấu Ràng buộc: x, y, width, height tính bằng điểm ảnh */
            highlight?: Record<string, never>;
            /**
             * Format: date-time
             * @description Thời điểm chụp
             */
            takenAt: string;
            /** @description Môi trường */
            environment?: string;
            /** @description REL được chụp cho Ràng buộc: Giai đoạn 8 (CR số 16) */
            rel?: string;
            /** @description Ảnh gốc Ràng buộc: Giai đoạn 8, ảnh chưa đánh dấu ở `.sdlc/stages/S8/screenshots/` (CR số 16) */
            original?: string;
        };
        /** Dòng thiết kế màn hình */
        ScreenDesignView: {
            /** @description Mã SCR */
            scr: string;
            /** @description Trạng thái */
            state: string;
            /** @description Tệp thiết kế trong prototype */
            file: string;
            /** @description Tập trường hiển thị */
            fields: string[];
            /** @description Đánh dấu "không tải dữ liệu" */
            noDataLoad: boolean;
            /** @description Lý do */
            noDataLoadReason?: string;
            /** @description Dòng có trong `screens.yaml` */
            designed: boolean;
            /** @description Tệp thiết kế có trong prototype */
            fileExists: boolean;
            /** @description Tên màn hình theo SRS Ràng buộc: SCR ngoài SRS thì vắng */
            name?: string;
            /** @description FR của màn hình theo SRS */
            frCodes?: string[];
            /** @description Tài liệu SRS đặc tả màn hình */
            srsDocId?: string;
            /** @description Pha của màn hình theo SRS */
            phase?: number;
            /**
             * @description Trạng thái thiết kế của SCR
             * @enum {string}
             */
            designStatus: "not_designed" | "missing_states" | "complete" | "field_mismatch";
            /** @description Trạng thái bắt buộc Ràng buộc: BR-S4-21; SCR ngoài SRS thì rỗng */
            requiredStates: string[];
            /** @description Trạng thái bắt buộc còn thiếu */
            missingStates: string[];
            /** @description Trường của SRS chưa có trong thiết kế Ràng buộc: BR-S4-03, của trạng thái default */
            missingFields: string[];
            /** @description Trường có trong thiết kế mà SRS không có */
            extraFields: string[];
        };
        /** Dòng thư viện ảnh chụp */
        ScreenshotView: {
            /** @description Mã SCR */
            scr: string;
            /** @description Trạng thái */
            state?: string;
            /** @description Kích thước */
            viewport: string;
            /** @description Mã commit của prototype */
            commit?: string;
            /** @description Tệp ảnh */
            file: string;
            /**
             * Format: date-time
             * @description Thời điểm chụp
             */
            takenAt: string;
            /**
             * @description Ảnh trong repo (trạng thái default) hay trong thư mục đệm
             * @enum {string}
             */
            source: "repo" | "cache";
            /** @description Ảnh còn hiện tại Ràng buộc: BR-S4-22 */
            current: boolean;
            /** @description Địa chỉ tệp ảnh Ràng buộc: Đường dẫn tương đối dưới /api/v1; vắng khi chỉ mục không có tệp */
            url?: string;
        };
        /** Vi phạm khả năng truy cập */
        A11yViolation: {
            /** @description Mã SCR */
            scr: string;
            /** @description Trạng thái */
            state: string;
            /** @description Quy tắc Ràng buộc: Mã quy tắc của axe-core */
            rule: string;
            /**
             * @description Mức Ràng buộc: serious và critical là "nghiêm trọng" (BR-S4-24)
             * @enum {string}
             */
            impact: "minor" | "moderate" | "serious" | "critical";
            /** @description Phần tử */
            element: string;
            /** @description Mã commit */
            commit: string;
        };
        /** Nhận xét */
        DesignComment: {
            /** @description Số thứ tự */
            id: number;
            /** @description Mã SCR */
            scr: string;
            /** @description Nội dung Ràng buộc: 5..2.000 ký tự (ERR-S4-02) */
            content: string;
            /** @description Người ghi */
            author: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
            /**
             * @description Trạng thái
             * @enum {string}
             */
            status: "new" | "fixed" | "to_cr" | "wont_fix";
            /** @description Mã CR Ràng buộc: Bắt buộc khi to_cr */
            crCode?: string;
            /** @description Lý do không sửa Ràng buộc: Bắt buộc khi wont_fix (ERR-S4-03) */
            wontFixReason?: string;
        };
        /** Kế hoạch công việc */
        WorkPlan: {
            /** @description Đợt Ràng buộc: Duy nhất */
            batch: string;
            /** @description FR của đợt Ràng buộc: Ít nhất 1 */
            frCodes: string[];
            /** @description DEF của đợt */
            defCodes?: string[];
            /** @description Số bản của kế hoạch Ràng buộc: Từ 1; tăng 1 mỗi bản sửa đổi được duyệt */
            version: number;
            /**
             * @description Chưa duyệt, Đã duyệt, Đang sửa đổi
             * @enum {string}
             */
            status: "draft" | "approved" | "revising";
            /** @description Cách tiếp cận Ràng buộc: 50..10.000 ký tự */
            approach: string;
            /** @description Thứ tự xây theo lớp Ràng buộc: Giá trị của Task.layer; có đủ mọi lớp đang có TSK */
            buildOrder: string[];
            /** @description Các mốc Ràng buộc: Mỗi tên 1..100 ký tự, không trùng */
            milestones?: string[];
            /** @description Rủi ro và giả định Ràng buộc: Tối đa 10.000 ký tự */
            risks?: string;
            /** @description Mã commit cơ sở: commit của nhánh chính mà kế hoạch đã đối chiếu thiết kế gần nhất */
            baselineCommit: string;
            /** @description Mục thiết kế để lại */
            deferred?: components["schemas"]["DeferredItem"][];
            /** @description Các bản sửa đổi Ràng buộc: Tối đa 1 bản chưa duyệt */
            revisions?: components["schemas"]["PlanRevision"][];
            /** @description Người duyệt */
            approvedBy?: string;
            /**
             * Format: date-time
             * @description Thời điểm duyệt
             */
            approvedAt?: string;
        };
        /** Mục thiết kế để lại */
        DeferredItem: {
            /** @description Mục thiết kế Ràng buộc: Như một phần tử của Task.designRefs */
            ref: string;
            /** @description Lý do để lại Ràng buộc: 10..1.000 ký tự (ERR-S5-08) */
            reason: string;
        };
        /** Bản sửa đổi kế hoạch */
        PlanRevision: {
            /** @description Số bản Ràng buộc: Bằng WorkPlan.version sau khi được duyệt */
            number: number;
            /** @description Lý do sửa đổi Ràng buộc: 10..5.000 ký tự (ERR-S5-10) */
            reason: string;
            /** @description Người mở */
            openedBy: string;
            /**
             * Format: date-time
             * @description Thời điểm mở
             */
            openedAt: string;
            /** @description Người duyệt */
            approvedBy?: string;
            /**
             * Format: date-time
             * @description Thời điểm duyệt
             */
            approvedAt?: string;
            /** @description TSK thêm, sửa, bỏ */
            changedTasks: string[];
        };
        /** TSK */
        Task: {
            /** @description Mã Ràng buộc: `^TSK-[0-9]{3,}$`; không cấp lại */
            code: string;
            /** @description Đợt */
            batch: string;
            /** @description Mô tả */
            description: string;
            /**
             * @description Lớp (BR-S5-25) Ràng buộc: Bắt buộc khi ghi qua API; TSK sửa tay thiếu lớp vẫn đọc được, duyệt kế hoạch báo ERR-S5-08 (BR-S5-25)
             * @enum {string}
             */
            layer?: "database" | "backend" | "api" | "frontend" | "integration" | "other";
            /** @description Mốc Ràng buộc: Có trong WorkPlan.milestones */
            milestone?: string;
            /** @description Thành phần Ràng buộc: CMP tồn tại */
            cmp: string;
            /** @description FR liên quan Ràng buộc: Ít nhất 1 FR hoặc 1 DEF */
            frCodes?: string[];
            /** @description DEF liên quan */
            defCodes?: string[];
            /** @description Mục thiết kế phải hiện thực Ràng buộc: Mỗi phần tử là tên thực thể, operationId của điểm cuối, mã SCR hoặc mã API tồn tại */
            designRefs?: string[];
            /** @description TSK phụ thuộc Ràng buộc: Không tạo thành vòng (ERR-S5-07) */
            dependsOn?: string[];
            /** @description Các bước thực hiện Ràng buộc: Ít nhất 1 khi duyệt kế hoạch (ERR-S5-08) */
            steps?: components["schemas"]["TaskStep"][];
            /** @description Điều kiện hoàn thành */
            doneCriteria: string;
            /** @description Dấu cần rà lại (FR-S5-22) Ràng buộc: Mặc định false */
            needsReview: boolean;
            /** @description Mã CR và mã bị đổi khiến TSK cần rà lại Ràng buộc: Có khi needsReview là true */
            reviewCauses?: string[];
            /**
             * @description Trạng thái
             * @enum {string}
             */
            status: "new" | "ready" | "in_progress" | "awaiting_accept" | "accepted" | "not_applicable";
            /** @description Nhánh Ràng buộc: `tsk/<mã>` */
            branch?: string;
            /** @description Số lần trả lại Ràng buộc: Mặc định 0 */
            returnCount: number;
            /** @description Lý do trả lại gần nhất */
            lastReturnReason?: string;
            /** @description Commit gộp nhánh Ràng buộc: Có khi accepted */
            mergeCommit?: string;
        };
        /** Bước thực hiện */
        TaskStep: {
            /** @description Số thứ tự Ràng buộc: Từ 1, liên tục trong một TSK */
            order: number;
            /** @description Việc làm Ràng buộc: 10..2.000 ký tự */
            action: string;
            /** @description Tệp dự kiến tạo hoặc sửa Ràng buộc: Tương đối so với gốc repo; ngoài `docs/` và `.sdlc/` */
            files?: string[];
            /** @description BR mà test của bước phải ghi mã Ràng buộc: BR tồn tại và được một FR của TSK tham chiếu */
            brCodes?: string[];
            /** @description Cách kiểm tra bước xong Ràng buộc: 1..500 ký tự */
            verify: string;
        };
        /** Gói ngữ cảnh */
        ContextPack: {
            /** @description TSK */
            task: string;
            /** @description Danh sách mục */
            items: components["schemas"]["ContextItem"][];
        };
        /** Mục của gói ngữ cảnh */
        ContextItem: {
            /** @description Tài liệu */
            docId: string;
            /** @description Mục */
            sectionId: string;
            /** @description Mã commit của nội dung */
            commit: string;
            /**
             * @description Do hệ thống lập hay người dùng thêm, bớt
             * @enum {string}
             */
            source: "system" | "user_add" | "user_remove";
        };
        /** Kết quả kiểm tra của TSK */
        TaskCheckResult: {
            /** @description TSK */
            task: string;
            /** @description Commit được kiểm */
            commit: string;
            /**
             * @description Loại kiểm tra
             * @enum {string}
             */
            checkType: "build" | "unit_test" | "lint" | "api_contract" | "migration" | "sast" | "secrets" | "dependencies";
            /** @description Công cụ */
            tool: string;
            /**
             * @description Kết quả
             * @enum {string}
             */
            outcome: "pass" | "fail" | "not_run";
            /** @description Phát hiện */
            findings: components["schemas"]["ToolFinding"][];
            /** @description Tỷ lệ phủ dòng Ràng buộc: 0..100, một chữ số thập phân; khi ToolConfig có coverageReport */
            coveragePercent?: string;
        };
        /** Kết quả review của TSK */
        TaskReview: {
            /** @description TSK */
            task: string;
            /** @description Commit đầu nhánh TSK được review */
            commit: string;
            /** @description Lần chạy của tác tử review */
            runId: string;
            /** @description Điểm gắn cờ */
            flags: components["schemas"]["TaskFlag"][];
        };
        /** Điểm gắn cờ của review TSK */
        TaskFlag: {
            /** @description Kiểm tra Ràng buộc: Mã CHK loại Gắn cờ của giai đoạn 5 */
            check: string;
            /** @description Tệp */
            file?: string;
            /** @description Dòng Ràng buộc: Từ 1 */
            line?: number;
            /** @description Nội dung */
            content: string;
        };
        /** Phát hiện của công cụ */
        ToolFinding: {
            /**
             * @description Mức theo SARIF Ràng buộc: error là mức "cao" (BR-S5-24)
             * @enum {string}
             */
            level: "note" | "warning" | "error";
            /** @description Vị trí */
            location?: string;
            /** @description Mô tả */
            description: string;
        };
        /** Cấu hình công cụ kiểm tra */
        ToolConfig: {
            /** @description Loại kiểm tra Ràng buộc: Như TaskCheckResult.checkType, hoặc load_test, active_scan */
            checkType: string;
            /** @description Tên công cụ Ràng buộc: Mặc định tên tệp của tham số đầu của lệnh */
            tool?: string;
            /** @description Lệnh chạy Ràng buộc: Danh sách tham số, không qua trình thông dịch lệnh */
            command: string[];
            /** @description Thư mục chạy Ràng buộc: Tương đối so với gốc repo */
            cwd: string;
            /** @description Thời gian chờ Ràng buộc: 1..86.400 */
            timeoutSeconds: number;
            /**
             * @description Cách đọc kết quả
             * @enum {string}
             */
            resultMode: "exit_code" | "sarif" | "junit" | "json_map";
            /** @description Tệp báo cáo Ràng buộc: Bắt buộc khi resultMode khác exit_code và lệnh không có {report} (báo cáo ở thư mục tạm) */
            reportPath?: string;
            /** @description Mức được coi là "cao" Ràng buộc: Tên mức trong thang của công cụ (info, low, medium, high, critical và tên đồng nghĩa) hoặc mức SARIF (note, warning, error); 1 đến 40 ký tự A-Z, a-z, 0-9, _, -; mặc định error; bắt buộc với sast, secrets, dependencies */
            highLevel?: string;
            /** @description Vị trí mảng khác biệt Ràng buộc: Với json_map; khóa cách nhau bằng dấu chấm, trống thì gốc là mảng */
            jsonPath?: string;
            /** @description Tệp tóm tắt độ phủ Ràng buộc: Tương đối so với gốc repo; tệp json-summary của Istanbul (total.lines.pct) */
            coverageReport?: string;
        };
        /** Đợt chạy SIT */
        TestRun: {
            /** @description Số thứ tự Ràng buộc: Tăng dần */
            seq: number;
            /** @description Bản build */
            build: string;
            /** @description Môi trường Ràng buộc: Môi trường tồn tại */
            environment: string;
            /** @description Người chạy */
            runBy: string;
            /**
             * Format: date-time
             * @description Bắt đầu
             */
            startedAt: string;
            /**
             * Format: date-time
             * @description Kết thúc
             */
            endedAt?: string;
            /** @description Mã lỗi khi đợt dừng giữa chừng (ERR-S6-07: môi trường mất kết nối) */
            stoppedBy?: string;
            /** @description Kết quả từng TC */
            results: components["schemas"]["TcResult"][];
        };
        /** Kết quả TC */
        TcResult: {
            /** @description Mã TC */
            tc: string;
            /** @description Bản build */
            build: string;
            /**
             * @description Kết quả
             * @enum {string}
             */
            outcome: "pass" | "fail" | "not_run";
            /** @description Kết quả từng bước */
            steps: components["schemas"]["StepResult"][];
            /** @description Bằng chứng Ràng buộc: Ở `.sdlc/stages/S6/evidence/`; không chứa thông tin xác thực */
            evidence?: string[];
            /** @description DEF liên quan */
            def?: string;
            /** @description Nhập thủ công */
            manual: boolean;
        };
        /** Kết quả một bước */
        StepResult: {
            /** @description Số bước */
            step: number;
            /**
             * @description Kết quả
             * @enum {string}
             */
            outcome: "pass" | "fail";
            /** @description Thông báo lỗi hoặc nhận xét */
            message?: string;
        };
        /** DEF */
        Defect: {
            /** @description Mã Ràng buộc: `^DEF-[0-9]{3,}$` */
            code: string;
            /** @description Tiêu đề Ràng buộc: 5 đến 150 ký tự (DEF ghi trước Pha 4 có thể thiếu) */
            title?: string;
            /** @description TC Ràng buộc: TC phát hiện */
            tc?: string;
            /** @description Bước UAT phát hiện Ràng buộc: Kịch bản và bước UAT */
            uatStep?: string;
            /** @description Mã yêu cầu Ràng buộc: Bắt buộc, trừ khi outOfScope */
            requirement?: string;
            /** @description Ngoài yêu cầu Ràng buộc: true thì phải có crCode (ERR-S6-05) */
            outOfScope: boolean;
            /** @description Mã CR */
            crCode?: string;
            /** @description Bản build */
            build: string;
            /**
             * @description Mức nghiêm trọng
             * @enum {string}
             */
            severity: "critical" | "high" | "medium" | "low";
            /** @description Bước tái hiện */
            reproSteps: string;
            /** @description Bằng chứng */
            evidence?: string[];
            /**
             * @description Trạng thái
             * @enum {string}
             */
            status: "new" | "fixing" | "awaiting_retest" | "closed" | "not_a_defect" | "deferred";
            /**
             * @description Nguồn
             * @enum {string}
             */
            source: "sit" | "uat" | "performance" | "security";
            /** @description Lý do Ràng buộc: Bắt buộc với not_a_defect, deferred (ERR-S6-03) */
            decisionReason?: string;
            /** @description Người quyết định Ràng buộc: Bắt buộc với not_a_defect, deferred */
            decidedBy?: string;
            /** @description Bản build chứa bản sửa */
            fixBuild?: string;
            /** @description Lịch sử trạng thái */
            history: components["schemas"]["StatusChange"][];
        };
        /** Thay đổi trạng thái */
        StatusChange: {
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
            /** @description Người đổi */
            by: string;
            /** @description Trạng thái cũ */
            from: string;
            /** @description Trạng thái mới */
            to: string;
        };
        /** Kết quả UAT */
        UatResult: {
            /** @description Kịch bản theo UC */
            uc: string;
            /** @description Bản build */
            build: string;
            /** @description Kết quả từng bước Ràng buộc: Bước fail bắt buộc có message (ERR-S6-06) */
            steps: components["schemas"]["StepResult"][];
            /** @description Bằng chứng Ràng buộc: Ở `.sdlc/stages/S6/evidence/`; không chứa thông tin xác thực */
            evidence?: string[];
            /** @description Người ghi */
            recordedBy: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            recordedAt: string;
        };
        /** Duyệt bộ test case */
        TestCaseApproval: {
            /** @description Người duyệt */
            approvedBy: string;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            approvedAt: string;
            /** @description Commit của bộ TC lúc duyệt */
            commit: string;
            /** @description Lịch sử sửa kết quả mong đợi sau khi duyệt */
            expectedEdits: components["schemas"]["ExpectedEdit"][];
        };
        /** Lần sửa kết quả mong đợi */
        ExpectedEdit: {
            /** @description TC */
            tc: string;
            /** @description Commit sửa */
            commit: string;
            /** @description Giá trị cũ */
            oldValue: string;
            /** @description Giá trị mới */
            newValue: string;
            /** @description Lý do sửa Ràng buộc: Bắt buộc khi sửa sau khi duyệt (DDD-06 mục 5.2) */
            reason?: string;
            /** @description Người sửa */
            editedBy?: string;
            /**
             * Format: date-time
             * @description Thời điểm sửa
             */
            editedAt?: string;
        };
        /** Môi trường */
        Environment: {
            /** @description Tên Ràng buộc: Duy nhất */
            name: string;
            /**
             * @description Loại Ràng buộc: Tối đa 1 môi trường production
             * @enum {string}
             */
            kind: "dev" | "sit" | "performance" | "rehearsal" | "production";
            /** @description Địa chỉ */
            address?: string;
            /** @description Đánh dấu production */
            isProduction: boolean;
            /** @description Dùng dữ liệu mẫu (SRS-08) Ràng buộc: Mặc định false */
            usesSampleData: boolean;
            /** @description Cấu hình: số máy, bộ xử lý, bộ nhớ */
            sizing?: string;
            /** @description Tên mục thông tin xác thực trong kho bí mật */
            secretRef?: string;
        };
        /** Kết quả đo hiệu năng */
        PerfResult: {
            /** @description NFR */
            nfr: string;
            /** @description Kịch bản tải Ràng buộc: Tệp kịch bản ở `docs/RELEASE/perf/` */
            scenario: string;
            /** @description Bản build */
            build: string;
            /** @description Môi trường Ràng buộc: Không phải production */
            environment: string;
            /** @description Cấu hình môi trường đo */
            sizing: string;
            /** @description Chỉ số */
            metric: string;
            /**
             * @description Phép so sánh
             * @enum {string}
             */
            comparator: "lte" | "lt" | "gte" | "gt";
            /** @description Ngưỡng */
            threshold: string;
            /** @description Giá trị đo */
            measured: string;
            /** @description Đạt hay không Ràng buộc: Theo BR-S7-23 */
            passed: boolean;
            /**
             * Format: date-time
             * @description Thời điểm
             */
            at: string;
        };
        /** Kịch bản tải */
        PerfScenario: {
            /** @description NFR Ràng buộc: Đúng một mã NFR */
            nfr: string;
            /** @description Tệp kịch bản Ràng buộc: Tệp `.js` dưới `docs/RELEASE/perf/` */
            script: string;
            /** @description Số người dùng ảo Ràng buộc: Lớn hơn 0 */
            targetLoad: number;
            /** @description Thời gian chạy (giây) Ràng buộc: Lớn hơn 0 */
            durationSeconds: number;
            /** @description Chỉ số, dạng `<tên>.<thống kê>` */
            metric: string;
            /**
             * @description Phép so sánh
             * @enum {string}
             */
            comparator: "lte" | "lt" | "gte" | "gt";
            /** @description Ngưỡng */
            threshold: string;
            /** @description Đơn vị */
            unit: string;
        };
        /** Văn bản cho phép */
        PentestPermit: {
            /** @description Số thứ tự */
            id: number;
            /** @description Hệ thống đích */
            targetSystem: string;
            /** @description Phạm vi Ràng buộc: Ít nhất 1; tên máy, địa chỉ IP hoặc dải CIDR */
            addresses: string[];
            /** @description Có gồm production */
            includesProduction: boolean;
            /**
             * Format: date-time
             * @description Bắt đầu
             */
            startsAt: string;
            /**
             * Format: date-time
             * @description Kết thúc Ràng buộc: Sau startsAt (ERR-S7-05)
             */
            endsAt: string;
            /** @description Người cho phép */
            grantedBy: string;
            /** @description Tệp văn bản */
            file: string;
        };
        /** Lần quét hoặc lần từ chối */
        ScanRun: {
            /** @description Số thứ tự */
            id: number;
            /** @description Văn bản cho phép Ràng buộc: Trống khi bị từ chối vì không có văn bản */
            permit?: number;
            /** @description Địa chỉ đích */
            address: string;
            /** @description Công cụ */
            tool: string;
            /** @description Người yêu cầu */
            requestedBy: string;
            /**
             * Format: date-time
             * @description Thời điểm yêu cầu
             */
            requestedAt: string;
            /**
             * @description Kết quả
             * @enum {string}
             */
            outcome: "completed" | "stopped_at_deadline" | "failed" | "refused";
            /** @description Lý do từ chối Ràng buộc: ERR-S7-01 đến ERR-S7-04 khi refused */
            refusalCode?: string;
            /**
             * Format: date-time
             * @description Bắt đầu
             */
            startedAt?: string;
            /**
             * Format: date-time
             * @description Kết thúc
             */
            endedAt?: string;
            /** @description Bản build */
            build?: string;
            /** @description Địa chỉ đã phân giải Ràng buộc: Mọi địa chỉ IP nhận được khi phân giải tên miền đích */
            resolvedAddresses?: string[];
        };
        /** Phát hiện bảo mật */
        SecurityFinding: {
            /** @description Số thứ tự */
            id: number;
            /** @description Mô tả */
            description: string;
            /**
             * @description Mức
             * @enum {string}
             */
            level: "low" | "medium" | "high" | "critical";
            /** @description Vị trí */
            location: string;
            /** @description Cách tái hiện */
            repro?: string;
            /** @description Khuyến nghị */
            recommendation?: string;
            /**
             * @description Trạng thái xử lý
             * @enum {string}
             */
            status: "new" | "in_progress" | "resolved" | "risk_accepted";
            /** @description Lý do chấp nhận rủi ro Ràng buộc: Bắt buộc khi risk_accepted */
            acceptReason?: string;
            /** @description Người quyết định Ràng buộc: Bắt buộc khi risk_accepted */
            acceptedBy?: string;
            /** @description DEF liên quan */
            def?: string;
            /** @description Bản build */
            build: string;
            /**
             * @description Nguồn
             * @enum {string}
             */
            source: "tool" | "external_report";
            /** @description Lần quét */
            scan?: number;
            /** @description Quy tắc Ràng buộc: Mã quy tắc của công cụ; cùng vị trí để nhận ra phát hiện trùng */
            rule?: string;
        };
        /** Kết quả nhập báo cáo pentest */
        PentestImport: {
            /** @description Phát hiện đã tạo */
            findings: components["schemas"]["SecurityFinding"][];
            /** @description Số dòng không đọc được Ràng buộc: Dòng thiếu cột bắt buộc hoặc mức không đổi được */
            skippedRows: number;
        };
        /** Mục checklist go-live */
        ChecklistItem: {
            /** @description Tên mục Ràng buộc: 8 mục cố định: build, config, data, backup, monitoring, communication, rollback, ops_docs; dự án thêm được mục */
            key: string;
            /** @description Người chịu trách nhiệm */
            owner: string;
            /** @description Hoàn thành Ràng buộc: Với ops_docs: giá trị tính từ trạng thái cổng 8 (BR-S7-25), chỉ đọc */
            done: boolean;
            /** @description Ghi chú */
            note?: string;
        };
        /** Biên bản diễn tập rollback */
        RollbackDrill: {
            /** @description Bản build */
            build: string;
            /** @description Môi trường Ràng buộc: Không phải production */
            environment: string;
            /** @description Người thực hiện */
            performedBy: string;
            /**
             * Format: date
             * @description Ngày
             */
            date: string;
            /** @description Thời gian thực tế Ràng buộc: Lớn hơn 0 */
            actualMinutes: number;
            /** @description Kết quả */
            passed: boolean;
        };
        /** Gói bằng chứng */
        EvidencePack: {
            /** @description REL Ràng buộc: `^REL-[0-9]+\.[0-9]+\.[0-9]+$` */
            rel: string;
            /** @description Thành phần Ràng buộc: Đủ 9 thành phần của FR-S7-12 */
            components: components["schemas"]["EvidenceComponent"][];
            /** @description Mã commit lúc lập gói */
            commit: string;
            /** @description Mã băm của tệp nén */
            fileHash?: string;
        };
        /** Thành phần gói bằng chứng */
        EvidenceComponent: {
            /**
             * @description Thành phần
             * @enum {string}
             */
            key: "scope" | "signoffs" | "acceptance" | "performance" | "security" | "open_defects" | "checklist" | "rollback_plan" | "rollback_drill";
            /** @description Có hay thiếu */
            present: boolean;
            /** @description Tệp hoặc bản ghi nguồn */
            source?: string;
        };
        /** REL */
        Release: {
            /** @description Mã Ràng buộc: `^REL-[0-9]+\.[0-9]+\.[0-9]+$`; duy nhất */
            code: string;
            /** @description Bản build */
            build: string;
            /** @description FR trong bản phát hành */
            frCodes: string[];
            /** @description DEF trong bản phát hành */
            defCodes?: string[];
            /**
             * @description Trạng thái Ràng buộc: Theo BR-S7-24
             * @enum {string}
             */
            status: "planned" | "deployed" | "failed" | "rolled_back";
            /**
             * Format: date-time
             * @description Thời điểm triển khai
             */
            deployedAt?: string;
            /** @description Người thực hiện Ràng buộc: Giữ vai trò ký Vận hành */
            deployedBy?: string;
            /** @description Kết quả */
            result?: string;
        };
        /** Cảnh báo */
        Alert: {
            /** @description Tên Ràng buộc: Duy nhất trong dự án (ERR-S8-01) */
            name: string;
            /** @description Ý nghĩa */
            meaning: string;
            /**
             * @description Mức
             * @enum {string}
             */
            level: "info" | "warning" | "critical";
            /** @description Nguồn phát */
            emitter: string;
            /** @description CMP liên quan */
            cmp?: string;
            /** @description Mục OPS xử lý Ràng buộc: Thiếu thì CHK-S8-03 không đạt */
            ops?: string;
        };
        /** Kết quả chạy thử */
        TrialRun: {
            /** @description Mục OPS Ràng buộc: Mục OPS loại thao tác */
            ops: string;
            /** @description Mã băm nội dung Ràng buộc: Mã băm nội dung mục lúc chạy thử (BR-S8-21) */
            contentHash: string;
            /** @description Người chạy */
            runBy: string;
            /**
             * Format: date
             * @description Ngày
             */
            date: string;
            /** @description Môi trường Ràng buộc: Không phải production (ERR-S8-02) */
            environment: string;
            /** @description Bản build */
            build: string;
            /** @description Kết quả */
            passed: boolean;
            /** @description Ghi chú */
            note?: string;
            /** @description Số thứ tự Ràng buộc: Chỉ ở đầu ra của `listTrialRuns`, `addTrialRun`; số của tệp (CR số 16) */
            seq?: number;
            /** @description Đã lệch mã băm Ràng buộc: Chỉ ở đầu ra; true khi mã băm hiện tại của mục khác `contentHash` (BR-S8-21, CR số 16) */
            stale?: boolean;
        };
        /** Mục xử lý lỗi */
        ErrorHelp: {
            /** @description Mã ERR Ràng buộc: ERR có đánh dấu hiển thị cho người dùng cuối; mỗi ERR đúng 1 mục */
            err: string;
            /** @description Thông báo */
            message: string;
            /** @description Nguyên nhân */
            cause: string;
            /** @description Cách xử lý */
            fix: string;
            /** @description Mục UG chứa */
            ug: string;
        };
        /** Release notes */
        ReleaseNotes: {
            /** @description REL Ràng buộc: `^REL-[0-9]+\.[0-9]+\.[0-9]+$` */
            rel: string;
            /**
             * @description Ngôn ngữ Ràng buộc: Mỗi REL 1 bản cho mỗi ngôn ngữ
             * @enum {string}
             */
            language: "vi" | "en";
            /** @description FR được nêu */
            frCodes: string[];
            /** @description DEF được nêu */
            defCodes: string[];
            /** @description Nội dung tệp (CR số 16) */
            content?: string;
            /** @description Mã còn thiếu Ràng buộc: Mã FR, DEF của REL chưa được nêu (BR-S8-25, CR số 16) */
            missing?: string[];
        };
        /** Mục cần cập nhật */
        UpdateItem: {
            /** @description REL Ràng buộc: `^REL-[0-9]+\.[0-9]+\.[0-9]+$` */
            rel: string;
            /** @description Mục Ràng buộc: Mục OPS hoặc UG */
            target: string;
            /** @description Lý do Ràng buộc: Mã SCR, FR, CMP hoặc tên cảnh báo đã đổi */
            cause: string[];
            /**
             * @description Trạng thái
             * @enum {string}
             */
            status: "pending" | "updated" | "no_change";
            /** @description Lý do không cần đổi Ràng buộc: Bắt buộc khi no_change */
            noChangeReason?: string;
            /** @description Mã băm gốc Ràng buộc: Mã băm của mục lúc lập danh sách; `updated` chỉ nhận khi mã băm hiện tại khác (CR số 16) */
            baseHash: string;
        };
        /** Bước của mục OPS */
        OpsStep: {
            /** @description Số bước */
            no: string;
            /** @description Thao tác */
            action: string;
            /** @description Kết quả mong đợi */
            expected: string;
            /** @description Dòng trong tệp */
            line: number;
        };
        /** Mục tài liệu vận hành */
        OpsItem: {
            /** @description Mã OPS */
            code: string;
            /** @description Tên mục */
            title: string;
            /** @description Phần của template chứa mục */
            part?: {
                title?: string;
                index?: number;
            };
            /**
             * @description Loại mục
             * @enum {string}
             */
            kind: "operation" | "reference";
            /** @description Điều kiện áp dụng */
            condition?: string;
            /** @description CMP liên quan */
            cmps: string[];
            /** @description Cảnh báo được xử lý */
            alerts: string[];
            /** @description Các bước */
            steps: components["schemas"]["OpsStep"][];
            /** @description Bước quay lui */
            rollback: components["schemas"]["OpsStep"][];
            /** @description Mã băm nội dung mục */
            hash: string;
            /** @description Tệp */
            file: string;
            /** @description Dòng */
            line: number;
            /**
             * @description Trạng thái chạy thử Ràng buộc: Chỉ mục loại thao tác (BR-S8-21)
             * @enum {string}
             */
            trialState?: "not_run" | "passed" | "failed" | "rerun_needed";
        };
        /** Bước của mục UG */
        UgStep: {
            /** @description Số bước */
            no: number;
            /** @description Thao tác */
            action: string;
            /** @description SCR của bước */
            scrs: string[];
            /** @description Ảnh của bước */
            image?: string;
            /** @description Dòng */
            line: number;
        };
        /** Mục hướng dẫn sử dụng */
        UgItem: {
            /** @description Mã UG */
            code: string;
            /** @description Tên mục */
            title: string;
            /** @description Tệp */
            file: string;
            /** @description Dòng */
            line: number;
            /** @description Vai trò của tệp hướng dẫn */
            guide: string;
            /** @description UC */
            ucs: string[];
            /** @description Vai trò áp dụng */
            roles: string[];
            /** @description Mục đích */
            purpose?: string;
            /** @description SCR */
            scrs: string[];
            /** @description FR */
            frs: string[];
            /** @description Các bước */
            steps: components["schemas"]["UgStep"][];
            /** @description Mã băm nội dung mục */
            hash: string;
        };
        /** Bước không chụp được */
        CaptureStepFailure: {
            /** @description Mục UG */
            ug: string;
            /** @description Bước */
            step: number;
            /** @description Bản build */
            build: string;
            /**
             * @description Ngôn ngữ giao diện
             * @enum {string}
             */
            uiLanguage: "vi" | "en";
            /** @description Lỗi Ràng buộc: ERR-S8-05 kèm thông báo của trình duyệt */
            error: string;
        };
        /** Lỗi */
        Error: {
            /** @description Mã ERR của SRS hoặc mã kỹ thuật SYS-nn */
            code: string;
            /** @description Thông báo theo ngôn ngữ giao diện của người dùng */
            message: string;
            /** @description Dữ liệu kèm theo, ví dụ số cổng, mã CR, tên tệp */
            details?: Record<string, never>;
        };
    };
    responses: {
        /** @description Không có quyền: ERR-PRJ-05 */
        Forbidden: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
        /** @description Yêu cầu sai lược đồ hoặc tham số: SYS-02 */
        BadRequest: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
        /** @description Không có đối tượng: SYS-03 */
        NotFound: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["Error"];
            };
        };
    };
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getSession: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        user?: components["schemas"]["User"];
                        /** @enum {string} */
                        uiLanguage: "vi" | "en";
                        setupDone: boolean;
                        version: string;
                    };
                };
            };
            403: components["responses"]["Forbidden"];
        };
    };
    exchangeToken: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    token: string;
                };
            };
        };
        responses: {
            /** @description Thành công, không có nội dung */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
        };
    };
    completeSetup: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    displayName: string;
                    email?: string;
                    /** @enum {string} */
                    uiLanguage: "vi" | "en";
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["User"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
        };
    };
    runDoctor: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        checks: components["schemas"]["DoctorCheck"][];
                    };
                };
            };
            403: components["responses"]["Forbidden"];
        };
    };
    setUiLanguage: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    uiLanguage: "vi" | "en";
                };
            };
        };
        responses: {
            /** @description Thành công, không có nội dung */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
        };
    };
    listDomainPacks: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DomainPackInfo"][];
                };
            };
            403: components["responses"]["Forbidden"];
        };
    };
    getGlossary: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                pack: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GlossaryTerm"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getConnection: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClaudeConnection"];
                };
            };
            403: components["responses"]["Forbidden"];
        };
    };
    saveConnection: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    mode: "subscription" | "api_key";
                    apiKey?: string;
                    models: string[];
                    prices?: components["schemas"]["ModelPrice"][];
                    currency?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClaudeConnection"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-AIC-01, ERR-AIC-02, ERR-AIC-03, ERR-AIC-04, ERR-AIC-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    testConnection: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ConnectionTestResult"];
                };
            };
            403: components["responses"]["Forbidden"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-AIC-01, ERR-AIC-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listProjects: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProjectSummary"][];
                };
            };
            403: components["responses"]["Forbidden"];
        };
    };
    createProject: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    code: string;
                    name: string;
                    description?: string;
                    repoPath: string;
                    /** @enum {string} */
                    riskLevel: "low" | "medium" | "high";
                    domainPack: string;
                    /** @enum {string} */
                    sourceLanguage: "vi" | "en";
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Project"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PRJ-01, ERR-PRJ-02, ERR-PRJ-03, ERR-PRJ-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getProject: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Project"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    updateProject: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name?: string;
                    description?: string;
                    /** @enum {string} */
                    riskLevel?: "low" | "medium" | "high";
                    currentPhase?: number;
                    params?: components["schemas"]["ProjectParams"];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Project"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-DOC-02 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PRJ-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getProjectOverview: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ProjectOverview"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveGateConfig: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    gates: components["schemas"]["GateConfig"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Project"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-DOC-02 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PRJ-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    saveAgentModels: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    agentModels: components["schemas"]["AgentModelConfig"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Project"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-AIC-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listUsers: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        users: components["schemas"]["User"][];
                        roles: components["schemas"]["RoleAssignment"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    addUser: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    displayName: string;
                    email: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["User"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-DOC-02 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PRJ-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    assignRoles: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                userId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    roles: string[];
                    signRoles: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RoleAssignment"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-DOC-02 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PRJ-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listAudit: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
                action?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuditRecord"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getStageWorkspace: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                stage: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StageWorkspace"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listDocuments: {
        parameters: {
            query?: {
                stage?: number;
                language?: "vi" | "en";
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Document"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getDocument: {
        parameters: {
            query?: {
                language?: "vi" | "en";
                commit?: string;
            };
            header?: never;
            path: {
                projectId: string;
                docId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentView"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-TRC-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    saveSection: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                docId: string;
                sectionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    content: string;
                    baseHash: string;
                    /** @enum {string} */
                    language: "vi" | "en";
                    /** @description Xác nhận sửa tài liệu Đã ký khi không có CR (ERR-DOC-03 với details.confirmable) */
                    confirmUnsigned?: boolean;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        commit: string;
                        violations: components["schemas"]["Violation"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-DOC-02 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-DOC-03, ERR-PRJ-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    allocateCode: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                docId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    prefix: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        code: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-DOC-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    retireItem: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                docId: string;
                code: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        commit: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-DOC-04, ERR-DOC-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listVersions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                docId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        versions: Record<string, never>[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    compareVersions: {
        parameters: {
            query: {
                from: string;
                to: string;
            };
            header?: never;
            path: {
                projectId: string;
                docId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        sections: Record<string, never>[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listOpenItems: {
        parameters: {
            query?: {
                status?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OpenItem"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    checkTrace: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    commit?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TraceReport"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-TRC-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getTraceReport: {
        parameters: {
            query?: {
                commit?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TraceReport"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-TRC-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getTraceMatrix: {
        parameters: {
            query?: {
                layers?: string;
                phase?: number;
                onlyGaps?: boolean;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rows: Record<string, never>[];
                        coverage: components["schemas"]["CoverageRow"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-TRC-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getCodeNeighbors: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                code: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CodeNeighbors"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    searchCodes: {
        parameters: {
            query: {
                q: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CodeEntry"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listGates: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["GateState"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listSubmissions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Submission"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    submitToGate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    documents: string[];
                    /** @enum {string} */
                    part?: "whole" | "design" | "execution";
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Submission"];
                };
            };
            /** @description Đã nhận, chạy nền (yêu cầu có tiêu đề Prefer: respond-async); theo dõi bằng streamRunEvents, sự kiện ended mang kết quả */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Lần chạy nền */
                        runId: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-GAT-06, ERR-DOC-01, ERR-TRC-01, ERR-PRJ-04, ERR-S7-10 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getSubmission: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
                seq: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Submission"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getReview: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
                seq: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Review"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    runReview: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
                seq: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-GAT-02, ERR-AIC-01, ERR-AIC-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    resolveFlag: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
                seq: string;
                flagId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    resolution: "fixed" | "accepted" | "not_applicable";
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Flag"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-GAT-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    approveSubmission: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
                seq: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    signRole: string;
                    note?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Signoff"];
                };
            };
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Signoff"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-GAT-07 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-GAT-02, ERR-GAT-04, ERR-GAT-05, ERR-PRJ-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    returnSubmission: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
                seq: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    signRole: string;
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReturnRecord"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-GAT-03, ERR-GAT-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listSignoffs: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                gate: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SignoffView"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listExports: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExportFile"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    createExport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    kind: "document" | "spec_table" | "trace_matrix";
                    docId?: string;
                    table?: string;
                    /** @enum {string} */
                    format: "docx" | "html" | "xlsx";
                    /** @enum {string} */
                    language: "vi" | "en";
                    /** @description Commit cần xuất (FR-PUB-03); bỏ trống là đầu nhánh */
                    commit?: string;
                    /** @description Ma trận truy vết: chuỗi tầng đang hiển thị (FR-TRC-08) */
                    layers?: string;
                    /** @description Ma trận truy vết: lọc pha */
                    phase?: number;
                    /**
                     * @description Ma trận truy vết: lọc tình trạng liên kết
                     * @enum {string}
                     */
                    status?: "all" | "gaps" | "full";
                    /** @description Ma trận truy vết: cụm tìm mã */
                    query?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExportFile"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PUB-01, ERR-PUB-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    downloadExport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                exportId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Tệp */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/octet-stream": string;
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getTranslationStatus: {
        parameters: {
            query: {
                language: "vi" | "en";
            };
            header?: never;
            path: {
                projectId: string;
                docId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        sections: Record<string, never>[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    translateDocument: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                docId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    language: "vi" | "en";
                    sections?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-AIC-01, ERR-AIC-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listCrs: {
        parameters: {
            query?: {
                status?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Cr"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    createCr: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    title: string;
                    description: string;
                    changedCodes: string[];
                    impact: components["schemas"]["ImpactLine"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Cr"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-CHG-01, ERR-CHG-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    previewImpact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    changedCodes: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        impact: components["schemas"]["ImpactLine"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-CHG-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getCr: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                crCode: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Cr"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    editImpact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                crCode: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    impact: components["schemas"]["ImpactLine"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Cr"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-CHG-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    approveCr: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                crCode: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Cr"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-GAT-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    rejectCr: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                crCode: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Cr"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-CHG-03, ERR-GAT-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listRuns: {
        parameters: {
            query?: {
                stage?: number;
                outcome?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    startRun: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    stage: number;
                    agentType: string;
                    target?: string;
                    instruction?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-AIC-01, ERR-AIC-04, ERR-GAT-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getRun: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                runId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    streamRunEvents: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                runId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Luồng sự kiện */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "text/event-stream": components["schemas"]["RunEvent"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    stopRun: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                runId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getUsageReport: {
        parameters: {
            query?: {
                from?: string;
                to?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rows: Record<string, never>[];
                        totalCost?: string;
                        unpricedRuns: number;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getGateReport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rows: Record<string, never>[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listEvalRuns: {
        parameters: {
            query?: {
                suitePath?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EvalRun"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
        };
    };
    startEvalRun: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    suitePath: string;
                    stages?: number[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EvalRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-AIC-01, ERR-PRJ-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getEvalRun: {
        parameters: {
            query?: {
                suitePath?: string;
            };
            header?: never;
            path: {
                evalRunId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EvalRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getIdeaBrief: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IdeaBrief"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveIdeaBrief: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["IdeaBrief"];
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["IdeaBrief"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S1-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    uploadIdeaAttachment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                    /** @description JSON mô tả tệp */
                    meta?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        path: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S1-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listClarifyQuestions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClarifyQuestion"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    answerClarifyQuestion: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                questionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    status: "answered" | "undecided";
                    answer?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ClarifyQuestion"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S1-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listSources: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        sources: components["schemas"]["Source"][];
                        dataPoints: components["schemas"]["DataPoint"][];
                        claims: components["schemas"]["Claim"][];
                        /** @description Báo cáo thị trường hiện có (bản gốc) và lần rà soát gần nhất; không có khi chưa có báo cáo */
                        report?: {
                            docId: string;
                            /** @enum {string} */
                            language: "vi" | "en";
                            review?: {
                                reviewer: string;
                                /** Format: date-time */
                                at: string;
                                /** @description false khi báo cáo đổi sau lần rà soát (ERR-S1-05) */
                                current: boolean;
                            };
                        };
                        /** @description Kết quả kiểm tra đường dẫn của lần thu thập gần nhất */
                        linkChecks: components["schemas"]["LinkCheck"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    markSource: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                sourceId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    status: "used" | "unused";
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Source"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    checkSourceLinks: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LinkCheck"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    completeMarketReview: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công, không có nội dung */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    decideOpenItem: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                itemId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    decision: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OpenItem"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S1-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    splitBrd: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    parts: Record<string, never>[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Document"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-DOC-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getBrdReview: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrdReviewLine"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    answerBrdReviewLine: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                lineId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    answer?: string;
                    /** @description Khuyến nghị cho điểm mở, dùng khi status = open_item */
                    recommendation?: string;
                    /**
                     * @description answered (mặc định, cần answer), open_item (thêm điểm mở của SRS), cr (đã tạo CR trên BRD từ dòng, cần crCode)
                     * @enum {string}
                     */
                    status?: "answered" | "open_item" | "cr";
                    crCode?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["BrdReviewLine"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    createCrFromReviewLine: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                lineId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        title: string;
                        description: string;
                        changedCodes: string[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listFunctions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        functions: components["schemas"]["FunctionItem"][];
                        approval?: components["schemas"]["FunctionListApproval"];
                        /** @description Bảng phạm vi theo pha của SRS (cột đầu Pha) và các pha của bảng */
                        scope?: {
                            header: string[];
                            rows: string[][];
                            phases: {
                                no: number;
                                label: string;
                            }[];
                        };
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveFunctions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    functions: components["schemas"]["FunctionItem"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        functions: components["schemas"]["FunctionItem"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-DOC-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    approveFunctions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["FunctionListApproval"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    rewriteSection: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                sectionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    docId: string;
                    instruction: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S2-01, ERR-S2-03, ERR-AIC-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    scanVagueWords: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["VagueWordHit"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    recomputeExamples: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExampleResult"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S2-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    renderDiagram: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    source: string;
                    /** @enum {string} */
                    type: "flowchart" | "sequence" | "state" | "usecase";
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        svg: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S2-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listConstraints: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TechConstraint"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveConstraints: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    constraints: components["schemas"]["TechConstraint"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        constraints: components["schemas"]["TechConstraint"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S3-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listArchOptions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ArchOption"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveOptionRatings: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                optionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    ratings: components["schemas"]["NfrRating"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ArchOption"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    chooseArchOption: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                optionId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        adr: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S3-01, ERR-S3-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    supersedeAdr: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                adr: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        adr: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-DOC-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getAssignment: {
        parameters: {
            query?: {
                phase?: number;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rows: Record<string, never>[];
                        stats: components["schemas"]["AssignmentStats"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveFrAssignment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                fr: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    cmps: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rows: Record<string, never>[];
                        stats: components["schemas"]["AssignmentStats"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-DOC-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getDataModel: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        entities: Record<string, never>[];
                        unused: string[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    compareApiSpec: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiDiff"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S3-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listIntegrationApis: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        contracts: {
                            api: string;
                            name: string;
                            component: string;
                            transport: string;
                            operations: string[];
                        }[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S3-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listThreats: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        threats: Record<string, never>[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getDesignTokens: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tokens: components["schemas"]["DesignTokens"];
                        approval?: components["schemas"]["TokensApproval"];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    approveDesignTokens: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TokensApproval"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listScreenFlows: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScreenFlow"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listScreenDesigns: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScreenDesignView"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    reviseScreen: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                scr: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    instruction: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S4-01, ERR-S4-05, ERR-AIC-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    captureScreens: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    screens?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        screenshots: components["schemas"]["Screenshot"][];
                        violations: components["schemas"]["A11yViolation"][];
                    };
                };
            };
            /** @description Đã nhận, chạy nền (yêu cầu có tiêu đề Prefer: respond-async); theo dõi bằng streamRunEvents, sự kiện ended mang kết quả */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Lần chạy nền */
                        runId: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S4-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listScreenshots: {
        parameters: {
            query?: {
                scr?: string;
                capture?: boolean;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScreenshotView"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listA11yViolations: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["A11yViolation"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listDesignComments: {
        parameters: {
            query?: {
                scr?: string;
                status?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DesignComment"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    addDesignComment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    scr: string;
                    content: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DesignComment"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S4-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    resolveDesignComment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                commentId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    status: "fixed" | "to_cr" | "wont_fix";
                    crCode?: string;
                    wontFixReason?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DesignComment"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S4-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    importDesign: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                    /** @description JSON mô tả tệp */
                    meta?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScreenDesign"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PUB-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listWorkPlans: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkPlan"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getWorkPlan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                planId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        plan: components["schemas"]["WorkPlan"];
                        tasks: components["schemas"]["Task"][];
                        coverage: Record<string, never>[];
                        coveragePercent: string;
                        progress: Record<string, never>[];
                        warnings: Record<string, never>[];
                        revision?: Record<string, never>;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveWorkPlan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                planId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    approach: string;
                    buildOrder: string[];
                    milestones?: string[];
                    risks?: string;
                    deferred?: components["schemas"]["DeferredItem"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkPlan"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-08, ERR-S5-10 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    approveWorkPlan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                planId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkPlan"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-07, ERR-S5-08 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    openPlanRevision: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                planId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkPlan"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-10 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    cancelPlanRevision: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                planId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkPlan"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-10 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listTasks: {
        parameters: {
            query?: {
                planId?: string;
                status?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Task"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveTasks: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    planId: string;
                    tasks: Record<string, never>[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tasks: components["schemas"]["Task"][];
                        created: string[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-07, ERR-S5-10 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tsk: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        task: components["schemas"]["Task"];
                        context: components["schemas"]["ContextPack"];
                        checks: components["schemas"]["TaskCheckResult"][];
                        review?: components["schemas"]["TaskReview"];
                        changes: Record<string, never>[];
                        /** @description Số bản sửa đổi chưa duyệt khi TSK mới chỉ có trong bản sửa đổi đó */
                        pendingRevision?: number;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    editContextPack: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tsk: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    add?: Record<string, never>[];
                    remove?: Record<string, never>[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContextPack"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    assignTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tsk: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-01, ERR-S5-02, ERR-S5-09, ERR-AIC-01, ERR-AIC-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    runTaskChecks: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tsk: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        results: components["schemas"]["TaskCheckResult"][];
                    };
                };
            };
            /** @description Đã nhận, chạy nền (yêu cầu có tiêu đề Prefer: respond-async); theo dõi bằng streamRunEvents, sự kiện ended mang kết quả */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Lần chạy nền */
                        runId: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    acceptTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tsk: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Task"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-04, ERR-S5-06 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    returnTask: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tsk: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Task"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S5-03 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    confirmTaskReview: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tsk: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Task"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getCodeTrace: {
        parameters: {
            query?: {
                phase?: number;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rows: Record<string, never>[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getToolConfig: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tools: components["schemas"]["ToolConfig"][];
                        isDefault: boolean;
                        missingBlocking: string[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveToolConfig: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    tools: components["schemas"]["ToolConfig"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tools: components["schemas"]["ToolConfig"][];
                        missingBlocking: string[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    testToolConfig: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    tool: components["schemas"]["ToolConfig"];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        tool: string;
                        /** @enum {string} */
                        outcome: "pass" | "fail" | "not_run";
                        exitCode?: number;
                        findings: components["schemas"]["ToolFinding"][];
                        durationMs: number;
                        reason?: string;
                        output: string;
                        /** @enum {string} */
                        via?: "direct" | "node" | "cmd";
                    };
                };
            };
            /** @description Đã nhận, chạy nền (yêu cầu có tiêu đề Prefer: respond-async); theo dõi bằng streamRunEvents, sự kiện ended mang kết quả */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Lần chạy nền */
                        runId: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Xung đột: ERR-AIC-06 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getTestCaseApproval: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestCaseApproval"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    approveTestCases: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestCaseApproval"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    editExpectedResult: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                tc: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    expected: string;
                    reason: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ExpectedEdit"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getTestCoverage: {
        parameters: {
            query?: {
                phase?: number;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        rows: Record<string, never>[];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listTestRuns: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestRun"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    startTestRun: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    build: string;
                    environment: string;
                    testCases?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestRun"];
                };
            };
            /** @description Đã nhận, chạy nền (yêu cầu có tiêu đề Prefer: respond-async); theo dõi bằng streamRunEvents, sự kiện ended mang kết quả */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Lần chạy nền */
                        runId: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S6-01, ERR-S6-07 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getTestRun: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                sitRunId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TestRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveManualResult: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                sitRunId: string;
                tc: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    steps: components["schemas"]["StepResult"][];
                    evidence?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TcResult"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S6-06 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listDefects: {
        parameters: {
            query?: {
                status?: string;
                severity?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Defect"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    createDefect: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    title: string;
                    tc?: string;
                    uatStep?: string;
                    requirement?: string;
                    outOfScope?: boolean;
                    crCode?: string;
                    build: string;
                    /** @enum {string} */
                    severity?: "critical" | "high" | "medium" | "low";
                    reproSteps: string;
                    /** @enum {string} */
                    source: "sit" | "uat" | "performance" | "security";
                    evidence?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Defect"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S6-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    changeDefectStatus: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                def: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    to: "fixing" | "awaiting_retest" | "closed" | "not_a_defect" | "deferred";
                    decisionReason?: string;
                    fixBuild?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Defect"];
                };
            };
            /** @description Đã nhận, chạy nền (yêu cầu có tiêu đề Prefer: respond-async); theo dõi bằng streamRunEvents, sự kiện ended mang kết quả */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        /** @description Lần chạy nền */
                        runId: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S6-03, ERR-S6-04 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listUatResults: {
        parameters: {
            query?: {
                build?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        scripts: Record<string, never>[];
                        results: components["schemas"]["UatResult"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    startUat: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                uc: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    build: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UatResult"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S6-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    saveUatResult: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                uc: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    build: string;
                    steps: components["schemas"]["StepResult"][];
                    evidence?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UatResult"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S6-06 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    composeAcceptanceReport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    build: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Document"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S6-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    uploadEvidence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                    /** @description JSON mô tả tệp */
                    meta?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        path: string;
                        sha256: string;
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    downloadEvidence: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                evidenceId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Tệp */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/octet-stream": string;
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listEnvironments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Environment"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveEnvironments: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    environments: components["schemas"]["Environment"][];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        environments: components["schemas"]["Environment"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S7-09 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    checkInfra: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        violations: components["schemas"]["Violation"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S7-09 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listPerfResults: {
        parameters: {
            query?: {
                build?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PerfResult"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    runPerfTest: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    build: string;
                    environment: string;
                    nfrs?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PerfResult"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S7-06 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listPerfScenarios: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PerfScenario"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listPermits: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PentestPermit"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    addPermit: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                    /** @description JSON mô tả tệp */
                    meta?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PentestPermit"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S7-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listScans: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScanRun"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    requestScan: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    address: string;
                    tool: string;
                    build: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ScanRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S7-01, ERR-S7-02, ERR-S7-03, ERR-S7-04, ERR-S7-06 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    importPentestReport: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                    /** @description JSON mô tả tệp */
                    meta?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PentestImport"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S7-07 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listFindings: {
        parameters: {
            query?: {
                status?: string;
                severity?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SecurityFinding"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    changeFindingStatus: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                findingId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    to: "in_progress" | "resolved" | "risk_accepted";
                    acceptReason?: string;
                    def?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SecurityFinding"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getChecklist: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChecklistItem"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    saveChecklistItem: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
                item: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    done: boolean;
                    owner?: string;
                    note?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ChecklistItem"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listRollbackDrills: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RollbackDrill"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    addRollbackDrill: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    build: string;
                    environment: string;
                    performedBy: string;
                    /** Format: date */
                    date: string;
                    actualMinutes: number;
                    passed: boolean;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RollbackDrill"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getEvidencePack: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EvidencePack"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    buildEvidencePack: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["EvidencePack"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-PUB-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    downloadEvidencePack: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Tệp */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/octet-stream": string;
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listReleases: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Release"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    createRelease: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    version: string;
                    build: string;
                    frCodes?: string[];
                    defCodes?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Release"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    recordDeployment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** Format: date-time */
                    deployedAt: string;
                    success: boolean;
                    rolledBack: boolean;
                    result?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Release"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S7-08 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listAlerts: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Alert"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    addAlert: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name: string;
                    meaning: string;
                    /** @enum {string} */
                    level: "info" | "warning" | "critical";
                    emitter?: string;
                    cmp?: string;
                    ops?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Alert"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S8-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    saveAlert: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                alertId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    name: string;
                    meaning: string;
                    /** @enum {string} */
                    level: "info" | "warning" | "critical";
                    emitter?: string;
                    cmp?: string;
                    ops?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Alert"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S8-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    checkOpsDocs: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        violations: components["schemas"]["Violation"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S8-06, ERR-S8-08 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listOpsItems: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["OpsItem"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    listTrialRuns: {
        parameters: {
            query?: {
                opsCode?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TrialRun"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    addTrialRun: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    ops: string;
                    environment: string;
                    build: string;
                    /** Format: date */
                    date: string;
                    passed: boolean;
                    note?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TrialRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S8-02 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listUgItems: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UgItem"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getUgCoverage: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        missingScreens: string[];
                        missingErrors: string[];
                        errorHelp: components["schemas"]["ErrorHelp"][];
                        itemIssues: components["schemas"]["Violation"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    captureGuideScreens: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    rel: string;
                    environment: string;
                    ugCodes?: string[];
                };
            };
        };
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        screenshots: components["schemas"]["Screenshot"][];
                        failures: components["schemas"]["CaptureStepFailure"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S8-03, ERR-S8-04, ERR-S8-05 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listGuideScreenshots: {
        parameters: {
            query?: {
                rel?: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        screenshots: components["schemas"]["Screenshot"][];
                        failures: components["schemas"]["CaptureStepFailure"][];
                    };
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    downloadGuideScreenshot: {
        parameters: {
            query: {
                path: string;
            };
            header?: never;
            path: {
                projectId: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Tệp */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/octet-stream": string;
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getReleaseNotes: {
        parameters: {
            query?: {
                language?: "vi" | "en";
            };
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ReleaseNotes"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    composeReleaseNotes: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AgentRun"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            /** @description Vi phạm quy tắc nghiệp vụ: ERR-S8-07, ERR-AIC-01 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listUpdateItems: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UpdateItem"][];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    resolveUpdateItem: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                projectId: string;
                rel: string;
                itemId: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    /** @enum {string} */
                    status: "updated" | "no_change";
                    noChangeReason?: string;
                };
            };
        };
        responses: {
            /** @description Thành công */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UpdateItem"];
                };
            };
            400: components["responses"]["BadRequest"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
}
